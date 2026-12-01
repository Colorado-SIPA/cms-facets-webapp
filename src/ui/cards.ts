import { html } from '../utils/html';
import { sanitizeHTML } from '../utils/sanitize-html';
import { sanitizeUrl } from '../utils/sanitize-url';
import { getUniqueId } from '../utils/get-unique-id';
import { renderRichText, markTooltipTerms } from './tooltip';
import { t, type Language } from '../i18n';

import type { ParsedItem, MetaDataValue, AppConfig, TooltipTerm } from '../types';

export function renderCards(items: ParsedItem[], root: ShadowRoot, config: AppConfig): void {
    const container = root.querySelector('.container_data');
    if (!container) return;

    if (items.length === 0) {
        container.innerHTML = html`
            <li class="text-center w-100 card"><h3>${t(config.lang, 'noResults')}</h3></li>
        `;
        return;
    }

    const instanceId = getUniqueId();

    container.innerHTML = items.map(item => {

        // Conditionally render the title as plain text or a link
        const titleHtml = (() => {
            if (item.link && item.link !== '') {

                // verify URL is fully formed
                const https = /^https?:\/\//i;
                if (https.test(item.link) === false) {
                    item.link = 'https://' + item.link;
                }

                return html`
                    <a href="${sanitizeUrl(item.link)}" class="links" target="_blank" rel="noopener noreferrer">${sanitizeHTML(item.title)}</a>
                `;
            }
            else return `${sanitizeHTML(item.title)}`;
        })();

        // Generate the Action Button with hidden A11y text
        const actionHtml = (() => {
            if (config.schema.cardActionText) {
                return html`
                    <button type="button" class="modal-button" data-action="open_modal" data-id="${item.id}" aria-haspopup="dialog">
                        ${sanitizeHTML(config.schema.cardActionText)} <span class="visually-hidden">${t(config.lang, 'about')} ${sanitizeHTML(item.title)}</span>
                   </button>`;
            }
            else return '';
        })();

        return html`
            <li class="card">
                <div class="card-body">
                    <h3 class="card-title">${titleHtml}</h3>
                    <div class="card-properties">
                        <ul class="properties-list">
                            ${renderMetaData(item.metaData, item.title, config.lang, `tt-${instanceId}-card-${item.id}`, config.tooltipTerms)}
                        </ul>
                    </div>
                    ${actionHtml}
                </div>
            </li>
        `}).join('');
}

/**
 * @param idPrefix Unique prefix for generated element ids (e.g. tooltips) within this render
 * @param tooltipTerms Terms that get a tooltip wherever they appear in a value
 */
export const renderMetaData = (
    metaData: MetaDataValue[],
    _title: string,
    lang: Language,
    idPrefix: string,
    tooltipTerms: TooltipTerm[]
): string => {
    return metaData.map((meta, index) => {
        const fieldId = `${idPrefix}-${index}`;
        let bubbles = '';

        // Escapes a value, turning any tooltip terms into tooltip triggers.
        // Link text can't contain buttons, so links (rendered below) are left as is.
        const isLink = meta.value !== '' && (meta.linkType === 'mailto' || meta.linkType === 'tel' || meta.linkType === 'web');
        const withTerms = (text: string, key: string): string => {
            if (isLink) return sanitizeHTML(text);
            const richText = renderRichText(markTooltipTerms(text, tooltipTerms), `${fieldId}-${key}`, lang);
            bubbles += richText.bubbles;
            return richText.inline;
        };

        // Pills and lists are marked item by item below
        const isBlockValue = (meta.format === 'pills' || meta.format === 'list') && meta.value !== '';
        let displayValue = meta.value === '' ? t(lang, 'notAvailable') : isBlockValue ? '' : withTerms(meta.value, 'value');

        // Format Pills and Lists
        if (isBlockValue) {

            // Split by comma ONLY if followed by an even number of quotes
            const rawItems = meta.value.split(/,(?=(?:(?:[^"]*"){2})*[^"]*$)/);
            const uniqueItems: string[] = [];
            const seen = new Set<string>();

            rawItems.forEach(item => {
                let cleanItem = item.trim().replace(/^"+|"+$/g, '').trim();

                if (cleanItem.length > 0) {
                    const lowerItem = cleanItem.toLowerCase();
                    if (!seen.has(lowerItem)) {
                        seen.add(lowerItem);
                        const displayItem = cleanItem.charAt(0).toUpperCase() + cleanItem.slice(1);
                        uniqueItems.push(displayItem);
                    }
                }
            });



            if (meta.format === 'pills') {
                const pills = uniqueItems
                    .map((item, i) => html`<li class="pill">${withTerms(item, `item-${i}`)}</li>`)
                    .join('');
                displayValue = html`<ul class="pill-container">${pills}</ul>`;
            } else if (meta.format === 'list') {
                const listItems = uniqueItems
                    .map((item, i) => html`<li>${withTerms(item, `item-${i}`)}</li>`)
                    .join('');
                displayValue = html`<ul class="bullet-list">${listItems}</ul>`;
            }
        }
        // handle links
        if (meta.linkType && meta.value !== '') {

            // process shortcodes for anchor text
            let linkText = meta.anchorText
                ? meta.anchorText.replace(/\[\[TITLE\]\]/gi, _title).replace(/\[\[COLUMN_VALUE\]\]/gi, meta.value)
                : '';

            // process shortcodes for aria-label
            let ariaLabelAttr = '';
            if (meta.ariaLabel) {
                const processedAria = meta.ariaLabel
                    .replace(/\[\[TITLE\]\]/gi, _title)
                    .replace(/\[\[COLUMN_VALUE\]\]/gi, meta.value);
                ariaLabelAttr = `aria-label="${sanitizeHTML(processedAria)}"`;
            }

            // email links
            if (meta.linkType === 'mailto') {
                linkText = linkText || meta.value; // Fallback
                displayValue = html`
                    <a href="mailto:${sanitizeHTML(meta.value)}" class="links" target="_blank" rel="noopener noreferrer" ${ariaLabelAttr}>
                        ${sanitizeHTML(linkText)}
                    </a>
                `;
            }

            // phone links
            else if (meta.linkType === 'tel') {
                linkText = linkText || meta.value; // Fallback
                displayValue = html`
                    <a href="tel:${sanitizeHTML(meta.value)}" class="links" target="_blank" rel="noopener noreferrer" ${ariaLabelAttr}>
                        ${sanitizeHTML(linkText)}
                    </a>
                `;
            }

            // web links
            else if (meta.linkType === 'web') {
                linkText = linkText || meta.value; // Fallback

                let webUrl = meta.value;
                const https = /^https?:\/\//i;

                if (https.test(webUrl) === false) {
                    webUrl = 'https://' + webUrl;
                }

                displayValue = html`
                    <a href="${sanitizeUrl(webUrl)}" class="links" target="_blank" rel="noopener noreferrer" ${ariaLabelAttr}>
                        ${sanitizeHTML(linkText)}
                    </a>
                `;
            }
        }

        const liClass = meta.format === 'pills' ? 'class="has-pills"' : 'class="property"';

        // Labels written as child content may contain tooltips
        let labelHtml = meta.label ? sanitizeHTML(meta.label) : '';
        let icons = '';
        if (meta.labelSegments) {
            const richText = renderRichText(meta.labelSegments, fieldId, lang);
            labelHtml = richText.inline;
            icons = richText.icons;
            bubbles = richText.bubbles + bubbles;
        }

        // Icon tooltips follow the value ("Label: Value (?)"). Pills and lists start on
        // their own line, so their icons follow the label instead ("Label: (?)").
        if (labelHtml && (isBlockValue || meta.format === 'pills')) {
            return html`
                <li ${liClass}><span class="label">${labelHtml}:${icons}</span>${bubbles} ${displayValue}</li>
            `;
        }
        if (labelHtml) {
            return html`
                <li ${liClass}><span class="label">${labelHtml}:</span> ${displayValue}${icons}${bubbles}</li>
            `;
        }
        return html`<li ${liClass}>${displayValue}${icons}${bubbles}</li>`;
    }).join('');
};