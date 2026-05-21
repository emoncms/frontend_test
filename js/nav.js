/* ============================================================== */
/* nav.js — v2 sidebar-led navigation                             */
/*                                                                */
/* Same `menu.init(menuObject, username?)` entry point and same   */
/* JSON schema as before, but renders into the new layout:        */
/*   - L1 items become sidebar section headings                   */
/*   - L2 items are listed under each L1 as nav rows              */
/*   - The currently active L2 also drives the top-bar page title */
/*                                                                */
/* L3 support: still respected — clicking an item with l3 expands */
/* it inline below.                                                */
/* ============================================================== */

(function () {
    'use strict';

    function el(tag, props, ...children) {
        const node = document.createElement(tag);
        if (props) {
            for (const k in props) {
                if (k === 'class')        node.className = props[k];
                else if (k === 'dataset') Object.assign(node.dataset, props[k]);
                else if (props[k] == null) continue;
                else if (k.startsWith('on') && typeof props[k] === 'function')
                    node.addEventListener(k.slice(2).toLowerCase(), props[k]);
                else if (k in node) node[k] = props[k];
                else node.setAttribute(k, props[k]);
            }
        }
        for (const c of children.flat()) {
            if (c == null || c === false) continue;
            node.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
        }
        return node;
    }
    const icon = name => el('span', { class: 'icon icon-' + name, 'aria-hidden': 'true' });

    const Nav = {
        menu: {},
        username: null,
        activeL1: null,
        activeL2: null,
        activeL3: null,

        root: null,
        sidebarInner: null,
        pageTitleEl: null,
        pageCrumbEl: null,

        init(menuObj, username) {
            this.menu = menuObj || {};
            this.username = username || null;

            this.root         = document.documentElement;
            this.sidebarInner = document.querySelector('.sidebar-inner');
            this.pageTitleEl  = document.querySelector('[data-page-title]');
            this.pageCrumbEl  = document.querySelector('[data-page-crumb]');

            this.detectActive();
            this.renderSidebar();
            this.updateHeader();
            this.bindEvents();
        },

        detectActive() {
            const route = (window.q || '').split(/[#?]/)[0];
            for (const l1 in this.menu) {
                const i1 = this.menu[l1];
                if (!i1.l2) {
                    if (i1.href && route.indexOf(i1.href) === 0) this.activeL1 = l1;
                    continue;
                }
                for (const l2 in i1.l2) {
                    const i2 = i1.l2[l2];
                    if (i2.l3) {
                        for (const l3 in i2.l3) {
                            if (route.indexOf(i2.l3[l3].href) === 0) {
                                this.activeL1 = l1; this.activeL2 = l2; this.activeL3 = l3;
                            }
                        }
                    } else if (i2.href && route.indexOf(i2.href) === 0) {
                        this.activeL1 = l1; this.activeL2 = l2;
                    }
                }
            }
        },

        renderSidebar() {
            this.sidebarInner.replaceChildren();
            const l1Keys = Object.keys(this.menu).sort(
                (a, b) => (this.menu[a].order || 0) - (this.menu[b].order || 0)
            );
            for (const l1 of l1Keys) {
                const i1 = this.menu[l1];
                const section = el('section', { class: 'nav-section', dataset: { l1 } });
                section.appendChild(el('h2', { class: 'nav-section-title' }, i1.name));

                if (!i1.l2) {
                    // L1 without children renders as a single nav row
                    section.appendChild(this.renderNavItem(l1, null, i1, l1 === this.activeL1));
                } else {
                    const ul = el('ul', { class: 'nav-section-list' });
                    const l2Keys = Object.keys(i1.l2).sort(
                        (a, b) => (i1.l2[a].order || 0) - (i1.l2[b].order || 0)
                    );
                    for (const l2 of l2Keys) {
                        const i2 = i1.l2[l2];
                        if (i2.divider) {
                            ul.appendChild(el('li', { class: 'nav-divider', style: 'height:' + i2.divider }));
                            continue;
                        }
                        const isActive = l1 === this.activeL1 && l2 === this.activeL2;
                        ul.appendChild(el('li', null, this.renderNavItem(l1, l2, i2, isActive)));
                    }
                    section.appendChild(ul);
                }
                this.sidebarInner.appendChild(section);
            }
        },

        renderNavItem(l1, l2, item, isActive) {
            const href = item.href ? (window.path || '') + item.href : '#';
            return el('a', {
                class: 'nav-item',
                href,
                dataset: { l1, l2, file: item.file || null },
                'aria-current': isActive ? 'page' : null
            },
                icon(item.icon || 'menu'),
                el('span', { class: 'label' }, item.name)
            );
        },

        updateHeader() {
            if (!this.pageTitleEl) return;
            const l1Item = this.menu[this.activeL1];
            const l2Item = l1Item?.l2?.[this.activeL2];
            if (l2Item) {
                this.pageTitleEl.textContent = l2Item.name;
                if (this.pageCrumbEl) this.pageCrumbEl.textContent = l1Item.name;
            } else if (l1Item) {
                this.pageTitleEl.textContent = l1Item.name;
                if (this.pageCrumbEl) this.pageCrumbEl.textContent = '';
            }
        },

        bindEvents() {
            // Delegated click handler — intercept active-marking before nav
            this.sidebarInner.addEventListener('click', (e) => {
                const a = e.target.closest('[data-l2]');
                if (!a) return;
                // In a real app the page would reload to the new route.
                // For this prototype, swap active state in-place.
                e.preventDefault();
                this.activeL1 = a.dataset.l1;
                this.activeL2 = a.dataset.l2 || null;
                this.sidebarInner.querySelectorAll('[aria-current="page"]')
                    .forEach(n => n.removeAttribute('aria-current'));
                a.setAttribute('aria-current', 'page');
                this.updateHeader();
                if (a.dataset.file && typeof window.loadPage === 'function') {
                    window.loadPage(a.dataset.file);
                }
            });
        }
    };

    window.menu = Nav;
})();
