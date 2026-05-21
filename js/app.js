/* ============================================================== */
/* app.js — colour mode toggle + dropdown delegation              */
/* ============================================================== */

(function () {
    'use strict';

    /* ── Colour mode ─────────────────────────────────────────── */
    const STORAGE_KEY = 'colormode';
    const LIGHT_CLASS = 'color-mode-light';

    function applyMode(mode) {
        document.documentElement.classList.toggle(LIGHT_CLASS, mode === 'light');
        const iconEl = document.querySelector('[data-colormode-icon]');
        if (iconEl) {
            iconEl.classList.remove('icon-sun', 'icon-moon');
            iconEl.classList.add(mode === 'light' ? 'icon-moon' : 'icon-sun');
        }
        const btn = document.querySelector('[data-colormode-toggle]');
        if (btn) btn.setAttribute('aria-pressed', String(mode === 'light'));
    }

    // Apply saved preference immediately to avoid flash
    const saved = localStorage.getItem(STORAGE_KEY) || 'dark';
    applyMode(saved);

    document.addEventListener('click', (e) => {
        const toggle = e.target.closest('[data-colormode-toggle]');
        if (!toggle) return;
        const next = document.documentElement.classList.contains(LIGHT_CLASS) ? 'dark' : 'light';
        localStorage.setItem(STORAGE_KEY, next);
        applyMode(next);
        dispatchEvent(new CustomEvent('colormodechange', { detail: { mode: next } }));
    });

    /* ── Dropdown ────────────────────────────────────────────── */
    document.addEventListener('click', (e) => {
        const trigger = e.target.closest('[data-dropdown-toggle]');
        const insideMenu = e.target.closest('.dropdown-menu');

        if (trigger) {
            e.preventDefault();
            const dd = trigger.closest('.dropdown');
            const wasOpen = dd.dataset.open === 'true';
            // Close all others
            document.querySelectorAll('.dropdown[data-open="true"]').forEach(d => d.dataset.open = 'false');
            if (!wasOpen) dd.dataset.open = 'true';
            return;
        }

        if (!insideMenu) {
            document.querySelectorAll('.dropdown[data-open="true"]').forEach(d => d.dataset.open = 'false');
        }
    });

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            document.querySelectorAll('.dropdown[data-open="true"]').forEach(d => d.dataset.open = 'false');
        }
    });

    /* ── Sidebar state machine ───────────────────────────────── */
    // Three states: expanded | collapsed | hidden
    const STATES = ['expanded', 'collapsed', 'hidden'];

    // Icon on the bottom toggle shows what the NEXT click will do.
    // expanded  → next click collapses  → show "contract" icon
    // collapsed → next click expands    → show "expand"   icon
    // hidden    → sidebar not visible   → icon is moot
    const STATE_ICON = {
        expanded:  'icon-contract',
        collapsed: 'icon-expand',
        hidden:    'icon-expand',
    };

    // mode: 'auto'   — resize drives sidebar state automatically
    //       'manual' — user has explicitly chosen a state; resize does not override
    // Re-enters 'auto' when the viewport is wide (≥1150 px) and the sidebar is
    // already expanded — matching the original v1 menu.js behaviour.
    let sidebarMode = 'auto';

    function applySidebarState(state) {
        document.documentElement.dataset.sidebar = state;
        // Refresh the icon on the bottom toggle
        document.querySelectorAll('[data-sidebar-toggle-icon]').forEach(iconEl => {
            iconEl.classList.remove('icon-expand', 'icon-contract');
            iconEl.classList.add(STATE_ICON[state]);
        });
    }

    // setSidebar — called when the user explicitly picks a state.
    // Marks mode as 'manual' so resize no longer overrides.
    function setSidebar(state) {
        if (!STATES.includes(state)) return;
        sidebarMode = 'manual';
        applySidebarState(state);
    }

    // autoSetSidebar — called by the resize handler only.
    // Does NOT mark mode as manual and does NOT write to localStorage.
    function autoSetSidebar(state) {
        if (!STATES.includes(state)) return;
        applySidebarState(state);
    }

    // Brand button: full 3-state cycle (expanded → collapsed → hidden → expanded).
    function cycleBrand() {
        const cur = document.documentElement.dataset.sidebar || 'expanded';
        const next = STATES[(STATES.indexOf(cur) + 1) % STATES.length];
        setSidebar(next);
    }

    // Sidebar bottom toggle and header hamburger: expand ↔ collapse on all screen
    // sizes. From 'hidden' (e.g. initial mobile state), always re-opens to
    // 'expanded'. This keeps behaviour consistent between mobile and desktop.
    function cycleRailToggle() {
        const cur = document.documentElement.dataset.sidebar || 'expanded';
        const next = cur === 'expanded' ? 'collapsed' : 'expanded';
        setSidebar(next);
    }

    // handleResize — mirrors the v1 menu.resize() logic.
    // In 'auto' mode the sidebar state tracks the viewport width.
    // In 'manual' mode we only re-enter 'auto' once the viewport is wide
    // enough that the sidebar is naturally at its expanded home position.
    function handleResize() {
        const w = innerWidth;
        const cur = document.documentElement.dataset.sidebar;

        // Re-enter auto mode: large screen + sidebar already expanded means
        // the user's earlier override is no longer relevant.
        if (w >= 1150 && cur === 'expanded') {
            sidebarMode = 'auto';
        }

        if (sidebarMode !== 'auto') return;

        if (w < 768) {
            if (cur !== 'hidden')    autoSetSidebar('hidden');
        } else if (w < 1150) {
            if (cur !== 'collapsed') autoSetSidebar('collapsed');
        } else {
            if (cur !== 'expanded')  autoSetSidebar('expanded');
        }
    }

    // Apply initial state on page load — always auto mode, derived from viewport.
    (function initSidebar() {
        const w = innerWidth;
        if (w < 768)       applySidebarState('hidden');
        else if (w < 1150) applySidebarState('collapsed');
        else               applySidebarState('expanded');
    })();

    window.addEventListener('resize', handleResize);

    document.addEventListener('click', (e) => {
        if (e.target.closest('[data-sidebar-brand-toggle]')) {
            e.preventDefault();
            cycleBrand();
            return;
        }
        if (e.target.closest('[data-sidebar-toggle]')) {
            e.preventDefault();
            cycleRailToggle();
            return;
        }
        // Mobile: tap on backdrop (anywhere outside sidebar) closes it
        if (innerWidth < 768
            && document.documentElement.dataset.sidebar === 'expanded'
            && !e.target.closest('.sidebar')
            && !e.target.closest('.brand')) {
            setSidebar('hidden');
        }
    });

    // ESC closes overlay sidebar on mobile
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape'
            && innerWidth < 768
            && document.documentElement.dataset.sidebar === 'expanded') {
            setSidebar('hidden');
        }
    });
})();
