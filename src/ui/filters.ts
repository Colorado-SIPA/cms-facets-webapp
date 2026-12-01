import { html } from '../utils/html';
import { sanitizeHTML } from '../utils/sanitize-html';
import { getUniqueId } from '../utils/get-unique-id';
import { renderRichText } from './tooltip';
import type { FilterOptions, ActiveFilters, FilterItemDef } from '../types';
import { t, type Language } from '../i18n';

export function renderFilters(available: FilterOptions, active: ActiveFilters, root: ShadowRoot, lang: Language): void {
    const container = root.querySelector('.filters');
    if (!container) return;
    const uniqueInstanceId = getUniqueId();

    const htmlContent = Object.entries(available).map(([label, groupDef], index) => {
        return createFilterGroup(label, label, groupDef.items, active, uniqueInstanceId, index + 1, lang);
    }).join('');

    container.innerHTML = htmlContent;
}

const createFilterGroup = (
    title: string,
    category: string,
    options: FilterItemDef[],
    active: ActiveFilters,
    instanceId: string,
    filterId: number,
    lang: Language
): string => {
    if (!options || options.length === 0) return '';

    const listItems = options.map((opt, index) => {
        const isChecked = active[category]?.some(f => f.label === opt.label) ? 'checked' : '';
        const inputId = `filter_${instanceId}_${filterId}_${index}`;

        let labelHtml = html`<label for="${inputId}">${sanitizeHTML(opt.label)}</label>`;
        let a11yAttrs = '';
        let tooltipBubbles = '';

        // A tooltip trigger (button) cannot live inside a <label>, so the label is split:
        // plain text stays clickable via <label for>, and aria-labelledby provides the full name.
        // Icon triggers sit after the named span so they stay out of the checkbox's name.
        if (opt.segments) {
            const nameId = `${inputId}_name`;
            const richText = renderRichText(opt.segments, inputId, lang, text => html`<label for="${inputId}">${text}</label>`);

            labelHtml = html`<span class="filter-label"><span id="${nameId}">${richText.inline}</span>${richText.icons}</span>`;
            a11yAttrs = `aria-labelledby="${nameId}" aria-describedby="${richText.ids.join(' ')}"`;
            tooltipBubbles = richText.bubbles;
        }

        return html`
            <li>
                <input
                    type="checkbox"
                    class="filter_items"
                    value="${sanitizeHTML(opt.value)}"
                    id="${inputId}"
                    data-action="toggle_filter"
                    data-category="${sanitizeHTML(category)}"
                    data-label="${sanitizeHTML(opt.label)}"
                    ${a11yAttrs}
                    ${isChecked}
                >
                ${labelHtml}
                ${tooltipBubbles}
            </li>
        `;
    }).join('');

    const ariaLabel = t(lang, 'filterGroupAria', { title: sanitizeHTML(title) });
    const titleId = `filter-title-${instanceId}-${filterId}`;
    const descId = `filter-desc-${instanceId}-${filterId}`;

    return html`
        <div class="filter-group-block" role="group" aria-labelledby="${titleId}" aria-describedby="${descId}">
            <h3 id="${titleId}" class="filter-group-title">${sanitizeHTML(title)}</h3>
            <span id="${descId}" class="visually-hidden">${ariaLabel}</span>
            <ul>
                ${listItems}
            </ul>
        </div>
    `;
};