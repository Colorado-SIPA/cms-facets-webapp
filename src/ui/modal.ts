import { html } from '../utils/html';
import { renderMetaData } from './cards';
import { getUniqueId } from '../utils/get-unique-id';
import type { ParsedItem, TooltipTerm } from '../types';
import { t, type Language } from '../i18n';

export function renderAndOpenModal(item: ParsedItem, root: ShadowRoot, lang: Language, tooltipTerms: TooltipTerm[]): void {
    const dialog = root.querySelector<HTMLDialogElement>('#details-modal');
    if (!dialog) return;

    const titleEl = dialog.querySelector('.modal-title');
    const bodyEl = dialog.querySelector('.modal-body');

    // 1. Set the Title
    if (titleEl) {
        titleEl.textContent = item.modalTitle;
    }

    // 2. Render the Data
    if (bodyEl) {
        bodyEl.innerHTML = html`
            <ul class="properties-list">
                ${renderMetaData(item.modalMetaData, item.modalTitle, lang, `tt-${getUniqueId()}-modal-${item.id}`, tooltipTerms)}
            </ul>
            
            <div>
                <button type="button" class="modal-button" id="close-details-btn">${t(lang, 'closeDetails')}</button>
            </div>
        `;
        const closeBtn = bodyEl.querySelector('#close-details-btn');
        if (closeBtn) {
            closeBtn.addEventListener('click', () => {
                dialog.close();
            });
        }
    }
    // 3. Open the Modal and Shift Focus
    dialog.showModal();
    if (titleEl) {
        (titleEl as HTMLElement).focus();
    }

    // 4. Make body inert
    if (dialog) {
        document.body.style.height = "100vh";
        document.body.style.overflow = 'hidden';
    }

    dialog.onclose = () => {
        document.body.style.removeProperty('height');
        document.body.style.removeProperty('overflow');
    };
}

export function hideModal(root: ShadowRoot): void {
    const dialog = root.querySelector<HTMLDialogElement>('#details-modal');
    if (dialog) {
        dialog.close();
    }
}