/**
 * Keeps the filter panel's `hidden` attribute in step with the viewport.
 *
 * Below the breakpoint the panel is a collapsible accordion, and `hidden`
 * follows the toggle button's aria-expanded state. At the breakpoint and
 * above, the panel is always shown, so `hidden` is removed: otherwise
 * DOM-based tools (e.g. HeadingsMap) treat the visible filter headings as hidden.
 */

// Must match the desktop breakpoint used in src/styles/sidebar.css, global.css and modal.css.
const DESKTOP_QUERY = '(min-width: 769px)';

export function setupFilterPanel(root: ShadowRoot | HTMLElement): void {
    const panel = root.querySelector('#filter-sidebar-content') as HTMLElement | null;
    const toggle = root.querySelector('.mobile-filter-toggle') as HTMLButtonElement | null;
    if (!panel || !toggle) return; // no sidebar when there are no filters

    const desktop = window.matchMedia(DESKTOP_QUERY);

    const sync = () => {
        panel.hidden = desktop.matches ? false : toggle.getAttribute('aria-expanded') !== 'true';
    };

    sync();
    desktop.addEventListener('change', sync);
}
