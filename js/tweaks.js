/* ============================================================== */
/* tweaks.js — vanilla designer dock                              */
/*                                                                */
/* Listens for the host's edit-mode messages, exposes a floating  */
/* panel of design tweaks, and persists changes via                */
/*   postMessage __edit_mode_set_keys                             */
/* (which the host writes back to the EDITMODE-BEGIN block in     */
/*  index.html so the chosen state survives a reload).            */
/* ============================================================== */

(function () {
    'use strict';

    const DEFAULTS = { brand: 'normal', topBar: 'zone' };
    const TWEAKS = Object.assign({}, DEFAULTS, window.__TWEAKS__ || {});

    /* ── Brand presets ────────────────────────────────────────── */
    const BRANDS = {
        subtle:  {
            base:   'oklch(0.68 0.07 232)',
            strong: 'oklch(0.60 0.08 232)',
            soft:   'oklch(0.68 0.07 232 / 0.10)',
        },
        normal:  {
            base:   'oklch(0.62 0.10 230)',
            strong: 'oklch(0.55 0.11 230)',
            soft:   'oklch(0.62 0.10 230 / 0.12)',
        },
        vibrant: {
            base:   'oklch(0.54 0.18 245)',
            strong: 'oklch(0.47 0.19 245)',
            soft:   'oklch(0.54 0.18 245 / 0.15)',
        },
    };

    function applyTweaks(t) {
        const b = BRANDS[t.brand] || BRANDS.normal;
        const root = document.documentElement;
        root.style.setProperty('--brand',        b.base);
        root.style.setProperty('--brand-strong', b.strong);
        root.style.setProperty('--brand-soft',   b.soft);
        root.dataset.topBar = t.topBar || 'zone';
    }

    // Apply immediately so the page renders with persisted tweaks
    applyTweaks(TWEAKS);

    /* ── Panel ────────────────────────────────────────────────── */
    const PANEL_HTML = `
      <div class="tweaks-header">
        <span><span class="dot"></span>Tweaks</span>
        <button class="tweaks-close" type="button" aria-label="Close">&times;</button>
      </div>
      <div class="tweaks-body">
        <section class="tweak-section">
          <h3>Brand intensity</h3>
          <div class="tweak-options" data-tweak="brand">
            <button type="button" data-value="subtle">
              <span class="tweak-swatch tweak-swatch-subtle"></span>
              <span>Subtle</span>
            </button>
            <button type="button" data-value="normal">
              <span class="tweak-swatch tweak-swatch-normal"></span>
              <span>Normal</span>
            </button>
            <button type="button" data-value="vibrant">
              <span class="tweak-swatch tweak-swatch-vibrant"></span>
              <span>Vibrant</span>
            </button>
          </div>
        </section>
        <section class="tweak-section">
          <h3>Top bar style</h3>
          <div class="tweak-options tweak-options-4" data-tweak="topBar">
            <button type="button" data-value="zone">
              <span class="tweak-preview tweak-preview-zone"></span>
              <span>Brand zone</span>
            </button>
            <button type="button" data-value="full">
              <span class="tweak-preview tweak-preview-full"></span>
              <span>Full bar</span>
            </button>
            <button type="button" data-value="split">
              <span class="tweak-preview tweak-preview-split"></span>
              <span>Two-tone</span>
            </button>
            <button type="button" data-value="accent">
              <span class="tweak-preview tweak-preview-accent"></span>
              <span>Accent rule</span>
            </button>
          </div>
        </section>
      </div>
    `;

    let panel = null;

    function ensurePanel() {
        if (panel) return panel;
        panel = document.createElement('aside');
        panel.className = 'tweaks-panel';
        panel.setAttribute('role', 'dialog');
        panel.setAttribute('aria-label', 'Design tweaks');
        panel.innerHTML = PANEL_HTML;
        document.body.appendChild(panel);
        wireEvents(panel);
        refreshSelected();
        return panel;
    }

    function refreshSelected() {
        if (!panel) return;
        panel.querySelectorAll('[data-tweak]').forEach(group => {
            const key = group.dataset.tweak;
            group.querySelectorAll('[data-value]').forEach(btn => {
                btn.classList.toggle('active', btn.dataset.value === TWEAKS[key]);
            });
        });
    }

    function wireEvents(panel) {
        panel.addEventListener('click', (e) => {
            if (e.target.closest('.tweaks-close')) {
                hidePanel();
                postParent({ type: '__edit_mode_dismissed' });
                return;
            }
            const btn = e.target.closest('[data-value]');
            if (!btn) return;
            const group = btn.closest('[data-tweak]');
            const key = group.dataset.tweak;
            const value = btn.dataset.value;
            if (TWEAKS[key] === value) return;
            TWEAKS[key] = value;
            applyTweaks(TWEAKS);
            refreshSelected();
            postParent({ type: '__edit_mode_set_keys', edits: { [key]: value } });
        });
    }

    function showPanel() {
        ensurePanel().dataset.open = 'true';
    }
    function hidePanel() {
        if (panel) panel.dataset.open = 'false';
    }
    function postParent(msg) {
        try { window.parent.postMessage(msg, '*'); } catch (_) {}
    }

    /* ── Top-bar toggle button ─────────────────────────────────── */
    document.addEventListener('click', (e) => {
        if (e.target.closest('[data-tweaks-toggle]')) {
            e.preventDefault();
            panel && panel.dataset.open === 'true' ? hidePanel() : showPanel();
        }
    });

    /* ── Host edit-mode wiring ───────────────────────────────── */
    window.addEventListener('message', (e) => {
        const t = e.data && e.data.type;
        if (t === '__activate_edit_mode')   showPanel();
        else if (t === '__deactivate_edit_mode') hidePanel();
    });
    // Announce availability AFTER listener is registered
    postParent({ type: '__edit_mode_available' });
})();
