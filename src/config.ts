import type { AppConfig, MetaDataDef, FilterGroupDef, FilterItemDef, RichTextSegment, TooltipTerm } from './types';
import { isLanguage } from './i18n';

export function initializeConfig(element: HTMLElement): AppConfig {
    const sheetId = element.getAttribute('sheet-id');
    const sheetName = element.getAttribute('sheet-name');
    const itemsPerPage = parseInt(element.getAttribute('items-per-page') || '20', 10);
    const rawLang = element.getAttribute('lang') || 'en';
    const lang = isLanguage(rawLang) ? rawLang : 'en';

    // Read the sort attribute (validate it matches our expected values)
    const rawSort = element.getAttribute('sort');
    const sort = (rawSort === 'random' || rawSort === 'alphabetical') ? rawSort : undefined;

    const columnsAttr = element.getAttribute('columns');
    const columns = columnsAttr ? parseInt(columnsAttr, 10) : 3;

    if (!sheetId || !sheetName) {
        throw new Error(`[Climate Facets] Critical Error: Missing 'sheet-id' or 'sheet-name' attributes.`);
    }

    // Parse Filters from the DOM
    const availableFilters: Record<string, FilterGroupDef> = {};
    const filterGroups = element.querySelectorAll('filter-group');

    filterGroups.forEach(group => {
        const titleEl = group.querySelector('filter-title');
        if (!titleEl || !titleEl.textContent) return;

        const title = titleEl.textContent.trim();
        const itemEls = group.querySelectorAll('filter-item');

        const items = Array.from(itemEls).map(el => {
            const segments = parseRichText(el);
            const label = segmentsToText(segments);
            const value = el.getAttribute('value') || label;
            const item: FilterItemDef = { label, value };
            if (segments.some(seg => seg.tooltip)) item.segments = segments;
            return item;
        }).filter(item => item.label !== '');

        const colsAttr = group.getAttribute('cols');
        const targetColumns = (() => {
            if (colsAttr) {
                return colsAttr.split(',').map(str => parseInt(str.trim(), 10)).filter(num => !isNaN(num))
            }
            return []
        })();

        const matchAttr = group.getAttribute('match');
        const operator = matchAttr && matchAttr.toLowerCase() === 'all' ? 'all' : 'any';

        if (items.length > 0) {
            availableFilters[title] = {
                items,
                targetColumns,
                operator
            };
        }
    });

    // Parse Card Layout from the DOM
    const titleEl = element.querySelector('card-title');
    const linkEl = element.querySelector('card-link');
    const actionEl = element.querySelector('card-action[trigger="modal"]');

    const cardTitleColumn = titleEl ? parseInt(titleEl.getAttribute('column') || '-1', 10) : -1;
    const cardLinkColumn = linkEl ? parseInt(linkEl.getAttribute('column') || '-1', 10) : -1;
    const cardActionText = actionEl ? actionEl.textContent?.trim() || 'View Details' : null;
    const cardMetaData: MetaDataDef[] = parseMetaDataElements(element, 'card-content');

    // Parse Modal Layout from the DOM
    const modalTitleEl = element.querySelector('modal-title');
    const modalTitleColumn = modalTitleEl ? parseInt(modalTitleEl.getAttribute('column') || '-1', 10) : -1;
    const modalMetaData: MetaDataDef[] = parseMetaDataElements(element, 'modal-content');

    // Collect tooltip terms for card and modal values
    const tooltipTerms = parseTooltipTerms(element);

    return {
        sheetId,
        sheetName,
        itemsPerPage,
        lang,
        sort,
        columns,
        availableFilters,
        tooltipTerms,
        schema: {
            cardTitleColumn,
            cardLinkColumn,
            cardMetaData,
            cardActionText,
            modalTitleColumn,
            modalMetaData
        }
    };
}

// Helper function to parse metadata for cards and modals
function parseMetaDataElements(rootElement: HTMLElement, selector: string): MetaDataDef[] {
    const metaData: MetaDataDef[] = [];

    rootElement.querySelectorAll(selector).forEach(meta => {
        const colStr = meta.getAttribute('column');
        if (colStr) {
            // Child content (which may include <tooltip-text>) can be used as the label.
            // When present, it is what gets displayed; the label attribute (if any) is
            // still preferred for filter matching.
            const labelAttr = meta.getAttribute('label')?.trim() || '';
            let segments = parseRichText(meta);

            // Children with only icon tooltips (no visible text) are appended to the label attribute
            if (segments.length > 0 && !segmentsToText(segments) && labelAttr) {
                segments = [{ text: labelAttr }, ...segments];
            }

            // Icons sit after the value, away from the label, so an empty icon is named after
            // its field ("More information about Service in Spanish") rather than "More information"
            const fieldLabel = segmentsToText(segments);
            if (fieldLabel) {
                segments = segments.map(seg => seg.icon && !seg.iconLabel ? { ...seg, iconLabel: fieldLabel } : seg);
            }

            metaData.push({
                anchorText: meta.getAttribute('anchor-text') || undefined,
                ariaLabel: meta.getAttribute('aria-label') || undefined,
                columnIndex: parseInt(colStr, 10),
                format: meta.getAttribute('format') || undefined,
                label: meta.getAttribute('label') || segmentsToText(segments) || undefined,
                labelSegments: segments.length > 0 ? segments : undefined,
                linkType: meta.getAttribute('link-type') || undefined,
            });
        }
    });

    return metaData;
}

/**
 * Converts an element's child content into text segments, turning each
 * <tooltip-text content="..."> into a segment with a tooltip.
 * Whitespace is collapsed the same way the browser would render it.
 *
 * Icon tooltips (<tooltip-text icon>) leave their wrapped text in place as
 * plain text, and their triggers are moved to the end, in source order.
 */
function parseRichText(element: Element): RichTextSegment[] {
    const raw: RichTextSegment[] = [];
    const icons: RichTextSegment[] = [];

    const walk = (node: Node) => {
        node.childNodes.forEach(child => {
            if (child.nodeType === Node.TEXT_NODE) {
                raw.push({ text: child.textContent || '' });
            }
            else if (child instanceof Element) {
                if (child.localName === 'tooltip-text') {
                    const text = child.textContent || '';
                    const tooltip = (child.getAttribute('content') || '').replace(/\s+/g, ' ').trim();
                    const iconAttr = child.getAttribute('icon');
                    const isIcon = iconAttr !== null && iconAttr.trim().toLowerCase() !== 'false';

                    if (tooltip && isIcon) {
                        raw.push({ text });
                        const iconLabel = text.replace(/\s+/g, ' ').trim();
                        icons.push(iconLabel
                            ? { text: '', tooltip, icon: true, iconLabel }
                            : { text: '', tooltip, icon: true });
                    }
                    else if (tooltip && text.trim()) {
                        // Keep surrounding whitespace outside of the trigger itself
                        if (/^\s/.test(text)) raw.push({ text: ' ' });
                        raw.push({ text: text.trim(), tooltip });
                        if (/\s$/.test(text)) raw.push({ text: ' ' });
                    } else {
                        raw.push({ text });
                    }
                }
                else {
                    walk(child);
                }
            }
        });
    };
    walk(element);

    // Collapse whitespace, merge adjacent plain text, and trim both ends
    const segments: RichTextSegment[] = [];
    let prevEndsWithSpace = true;

    for (const seg of raw) {
        let text = seg.text.replace(/\s+/g, ' ');
        if (prevEndsWithSpace) text = text.replace(/^ /, '');
        if (!text) continue;
        prevEndsWithSpace = text.endsWith(' ');

        const last = segments[segments.length - 1];
        if (!seg.tooltip && last && !last.tooltip) {
            last.text += text;
        } else {
            segments.push(seg.tooltip ? { text, tooltip: seg.tooltip } : { text });
        }
    }

    const last = segments[segments.length - 1];
    if (last) {
        last.text = last.text.replace(/ $/, '');
        if (!last.text) segments.pop();
    }

    return [...segments, ...icons];
}

/**
 * Every <tooltip-text> that wraps text defines a term, wherever it is written
 * (filter items, card and modal labels, or <tooltip-glossary>). If a term is
 * defined more than once, the first definition in source order wins.
 */
function parseTooltipTerms(element: HTMLElement): TooltipTerm[] {
    const terms: TooltipTerm[] = [];
    const seen = new Set<string>();

    element.querySelectorAll('tooltip-text').forEach(el => {
        const term = (el.textContent || '').replace(/\s+/g, ' ').trim();
        const tooltip = (el.getAttribute('content') || '').replace(/\s+/g, ' ').trim();
        if (!term || !tooltip || seen.has(term)) return;

        seen.add(term);
        terms.push({ term, tooltip });
    });

    return terms;
}

function segmentsToText(segments: RichTextSegment[]): string {
    return segments.map(seg => seg.text).join('');
}