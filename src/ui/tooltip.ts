import { html } from '../utils/html';
import { sanitizeHTML } from '../utils/sanitize-html';
import { t, type Language } from '../i18n';
import type { RichTextSegment, TooltipTerm } from '../types';

/** Circled question mark used by icon tooltips. Decorative: the button's name comes from visually hidden text. */
const QUESTION_ICON = html`
    <svg class="tooltip-icon" aria-hidden="true" focusable="false" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <circle cx="12" cy="12" r="10"/>
        <path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6V14"/>
        <circle cx="12" cy="17.5" r="1.1" fill="currentColor" stroke="none"/>
    </svg>
`;

export interface RichTextResult {
    /** The visible text, with each text tooltip rendered as a trigger button */
    inline: string;
    /** Icon tooltip triggers. These always follow the inline text and are not part of it. */
    icons: string;
    /** The tooltip bubbles. Place these outside of any element used to compute an accessible name. */
    bubbles: string;
    /** The ids of the tooltip bubbles (e.g. for aria-describedby) */
    ids: string[];
}

/**
 * Renders author-supplied text segments, turning tooltip segments into
 * accessible tooltip triggers. Plain text can optionally be wrapped
 * (e.g. in a <label>) via `wrapText`, which receives already-escaped text.
 *
 * Icon tooltips are returned separately (`icons`) so callers can keep them
 * out of an accessible name (e.g. a filter checkbox's aria-labelledby).
 */
export function renderRichText(
    segments: RichTextSegment[],
    idPrefix: string,
    lang: Language,
    wrapText: (escapedText: string) => string = text => text
): RichTextResult {
    const ids: string[] = [];
    let bubbles = '';
    let inline = '';
    let icons = '';

    for (const seg of segments) {
        if (!seg.tooltip) {
            inline += wrapText(sanitizeHTML(seg.text));
            continue;
        }

        const id = `${idPrefix}-tip-${ids.length}`;
        ids.push(id);
        bubbles += html`<span class="tooltip-bubble" id="${id}" role="tooltip" popover="manual">${sanitizeHTML(seg.tooltip)}</span>`;

        if (seg.icon) {
            const name = seg.iconLabel
                ? t(lang, 'moreInformationAbout', { term: seg.iconLabel })
                : t(lang, 'moreInformation');
            icons += html`<button type="button" class="tooltip-trigger tooltip-trigger--icon" aria-describedby="${id}" data-tooltip="${id}">${QUESTION_ICON}<span class="visually-hidden">${sanitizeHTML(name)}</span></button>`;
        } else {
            inline += html`<button type="button" class="tooltip-trigger" aria-describedby="${id}" data-tooltip="${id}">${sanitizeHTML(seg.text)}</button>`;
        }
    }

    return { inline, icons, bubbles, ids };
}

// ---------------------------------------------------------------------------
// Tooltip terms in spreadsheet values
// ---------------------------------------------------------------------------

interface TermMatcher {
    pattern: RegExp;
    tooltips: Map<string, string>;
}

const termMatchers = new WeakMap<TooltipTerm[], TermMatcher | null>();

function getTermMatcher(terms: TooltipTerm[]): TermMatcher | null {
    let matcher = termMatchers.get(terms);
    if (matcher !== undefined) return matcher;

    matcher = null;
    if (terms.length > 0) {
        // Longest first, so "HEAR Single-Family" wins over "HEAR" when both are defined
        const alternatives = [...terms]
            .sort((a, b) => b.term.length - a.term.length)
            .map(({ term }) => term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/ /g, '\\s+'));

        // Whole words only, so "HEAR" does not match inside "HEARING"
        matcher = {
            pattern: new RegExp(`(?<![\\p{L}\\p{N}])(?:${alternatives.join('|')})(?![\\p{L}\\p{N}])`, 'gu'),
            tooltips: new Map(terms.map(({ term, tooltip }) => [term, tooltip])),
        };
    }

    termMatchers.set(terms, matcher);
    return matcher;
}

/**
 * Splits a spreadsheet value into segments, turning tooltip terms into tooltip
 * segments for `renderRichText`. Matching is case-sensitive and whole-word.
 * Each term is marked once per value, so a repeated term adds only one tab stop.
 */
export function markTooltipTerms(text: string, terms: TooltipTerm[]): RichTextSegment[] {
    const matcher = getTermMatcher(terms);
    if (!matcher || !text) return [{ text }];

    const segments: RichTextSegment[] = [];
    const marked = new Set<string>();
    let last = 0;

    for (const match of text.matchAll(matcher.pattern)) {
        const term = match[0].replace(/\s+/g, ' ');
        const tooltip = matcher.tooltips.get(term);
        if (!tooltip || marked.has(term)) continue;
        marked.add(term);

        if (match.index > last) segments.push({ text: text.slice(last, match.index) });
        segments.push({ text: match[0], tooltip });
        last = match.index + match[0].length;
    }

    if (last < text.length) segments.push({ text: text.slice(last) });
    return segments;
}

// ---------------------------------------------------------------------------
// Runtime behavior
// ---------------------------------------------------------------------------

type OpenedBy = 'hover' | 'focus' | 'click';

interface ActiveTooltip {
    trigger: HTMLElement;
    bubble: HTMLElement;
    openedBy: OpenedBy;
}

const OPENED_BY_RANK: Record<OpenedBy, number> = { hover: 0, focus: 1, click: 2 };
const SHOW_DELAY = 100;
const HIDE_DELAY = 200;
const GAP = 8;
const VIEWPORT_MARGIN = 8;

/**
 * Wires up tooltip behavior for every `.tooltip-trigger` inside the root.
 * - Mouse hover and keyboard focus show the tooltip (WCAG 1.4.13: hoverable, persistent).
 * - Click / tap toggles it (touch support).
 * - Escape or clicking elsewhere dismisses it.
 * Bubbles use the Popover API so they render in the top layer and are never
 * clipped by scrolling containers (filter lists, the modal dialog).
 */
export function setupTooltips(root: ShadowRoot): void {
    let active: ActiveTooltip | null = null;
    let showTimer: number | undefined;
    let hideTimer: number | undefined;
    let frame: number | undefined;
    let suppressDialogCancel = false;

    const clearTimers = () => {
        window.clearTimeout(showTimer);
        window.clearTimeout(hideTimer);
    };

    // Returns the open tooltip, discarding it if it was removed by a re-render
    const current = (): ActiveTooltip | null => {
        if (active && !(active.trigger.isConnected && active.bubble.isConnected)) {
            active = null;
        }
        return active;
    };

    const getTrigger = (target: EventTarget | null): HTMLElement | null =>
        target instanceof Element ? target.closest<HTMLElement>('.tooltip-trigger') : null;

    const getBubble = (trigger: HTMLElement): HTMLElement | null => {
        const id = trigger.dataset.tooltip;
        return id ? root.querySelector<HTMLElement>(`#${CSS.escape(id)}`) : null;
    };

    const isWithinActive = (node: EventTarget | null): boolean =>
        !!active && node instanceof Node && (active.trigger.contains(node) || active.bubble.contains(node));

    function show(trigger: HTMLElement, openedBy: OpenedBy): void {
        clearTimers();

        const open = current();
        if (open && open.trigger === trigger) {
            if (OPENED_BY_RANK[openedBy] > OPENED_BY_RANK[open.openedBy]) open.openedBy = openedBy;
            return;
        }

        hide();
        const bubble = getBubble(trigger);
        if (!bubble) return;

        bubble.classList.add('is-open');
        if (typeof bubble.showPopover === 'function') {
            try { bubble.showPopover(); } catch { /* already open */ }
        }

        active = { trigger, bubble, openedBy };
        position();
    }

    function hide(): void {
        clearTimers();
        if (!active) return;

        const { bubble } = active;
        active = null;

        bubble.classList.remove('is-open');
        if (typeof bubble.hidePopover === 'function') {
            try { bubble.hidePopover(); } catch { /* already hidden or removed */ }
        }
    }

    function position(): void {
        const open = current();
        if (!open) return;
        const { trigger, bubble } = open;

        // Reset before measuring so the previous position doesn't constrain the width
        bubble.style.top = '0px';
        bubble.style.left = '0px';

        const t = trigger.getBoundingClientRect();
        const b = bubble.getBoundingClientRect();
        const viewportWidth = document.documentElement.clientWidth;

        // Prefer above the trigger; flip below when there isn't room
        let top = t.top - b.height - GAP;
        let placement = 'top';
        if (top < VIEWPORT_MARGIN) {
            top = t.bottom + GAP;
            placement = 'bottom';
        }

        // Center horizontally on the trigger, clamped to the viewport
        const maxLeft = viewportWidth - b.width - VIEWPORT_MARGIN;
        const left = Math.max(VIEWPORT_MARGIN, Math.min(t.left + t.width / 2 - b.width / 2, maxLeft));

        bubble.style.top = `${Math.round(top)}px`;
        bubble.style.left = `${Math.round(left)}px`;
        bubble.dataset.placement = placement;
    }

    const schedulePosition = () => {
        if (!active || frame !== undefined) return;
        frame = requestAnimationFrame(() => {
            frame = undefined;
            position();
        });
    };

    // 1. Mouse hover (touch and pen are handled by click)
    root.addEventListener('pointerover', (e) => {
        const event = e as PointerEvent;
        if (event.pointerType !== 'mouse') return;

        if (isWithinActive(event.target)) {
            window.clearTimeout(hideTimer);
            return;
        }

        const trigger = getTrigger(event.target);
        if (!trigger) return;

        window.clearTimeout(showTimer);
        showTimer = window.setTimeout(() => show(trigger, 'hover'), SHOW_DELAY);
    });

    root.addEventListener('pointerout', (e) => {
        const event = e as PointerEvent;
        if (event.pointerType !== 'mouse') return;

        // Cancel a pending show if the pointer left before the delay elapsed
        const from = getTrigger(event.target);
        if (from && !(event.relatedTarget instanceof Node && from.contains(event.relatedTarget))) {
            window.clearTimeout(showTimer);
        }

        // Only hover-opened tooltips close on pointer leave; allow time to move onto the bubble
        if (!active || active.openedBy !== 'hover') return;
        if (!isWithinActive(event.target) || isWithinActive(event.relatedTarget)) return;

        window.clearTimeout(hideTimer);
        hideTimer = window.setTimeout(hide, HIDE_DELAY);
    });

    // 2. Keyboard focus
    root.addEventListener('focusin', (e) => {
        const trigger = getTrigger(e.target);
        if (trigger && trigger.matches(':focus-visible')) show(trigger, 'focus');
    });

    root.addEventListener('focusout', (e) => {
        const open = current();
        if (!open || open.openedBy === 'hover' || e.target !== open.trigger) return;
        if (isWithinActive((e as FocusEvent).relatedTarget)) return;
        hide();
    });

    // 3. Click / tap toggles the tooltip
    root.addEventListener('click', (e) => {
        const trigger = getTrigger(e.target);
        if (!trigger) return;

        const open = current();
        if (open && open.trigger === trigger && open.openedBy === 'click') {
            hide();
        } else {
            show(trigger, 'click');
        }
    });

    // 4. Clicking anywhere else dismisses the tooltip
    document.addEventListener('click', (e) => {
        const open = current();
        if (!open) return;

        const path = e.composedPath();
        if (path.includes(open.trigger) || path.includes(open.bubble)) return;
        hide();
    });

    // 5. Escape dismisses the tooltip without also closing the modal
    document.addEventListener('keydown', (e) => {
        if (e.key !== 'Escape' || !current()) return;

        hide();
        e.preventDefault();

        suppressDialogCancel = true;
        window.setTimeout(() => { suppressDialogCancel = false; });
    });

    // Fallback: some browsers still fire the dialog's cancel event after a prevented keydown
    root.addEventListener('cancel', (e) => {
        if (suppressDialogCancel) e.preventDefault();
    }, true);

    // Hide any open tooltip when the modal closes
    root.addEventListener('close', () => hide(), true);

    // 6. Keep the bubble attached to its trigger
    root.addEventListener('scroll', schedulePosition, { capture: true, passive: true });
    window.addEventListener('scroll', schedulePosition, { passive: true });
    window.addEventListener('resize', schedulePosition);
}
