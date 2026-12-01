import type { Language } from './i18n';

// 1. Core Configuration Types
// --------------------------------------------------------

/**
 * A run of author-supplied text. When `tooltip` is set, the text is rendered
 * as an accessible tooltip trigger (see <tooltip-text content="...">).
 * Icon tooltips (<tooltip-text icon>) have empty `text` and are placed after
 * the label (filters) or after the value (cards and the modal); `iconLabel`
 * names the icon button ("More information about {iconLabel}").
 */
export interface RichTextSegment {
    text: string;
    tooltip?: string;
    icon?: boolean;
    iconLabel?: string;
}

/**
 * A term defined by a <tooltip-text> that wraps text. Wherever the term
 * appears in a card or modal value, it gets the same tooltip.
 */
export interface TooltipTerm {
    term: string;
    tooltip: string;
}

export interface MetaDataDef {
    anchorText?: string;
    ariaLabel?: string;
    columnIndex: number;
    format?: string;
    label?: string;
    labelSegments?: RichTextSegment[];
    linkType?: string;
}

export interface SchemaConfig {
    cardActionText: string | null;
    cardLinkColumn: number;
    cardMetaData: MetaDataDef[];
    cardTitleColumn: number;
    modalMetaData: MetaDataDef[];
    modalTitleColumn: number;
}

export interface AppConfig {
    availableFilters: FilterOptions;
    columns: number;
    itemsPerPage: number;
    lang: Language;
    schema: SchemaConfig;
    sheetId: string;
    sheetName: string;
    sort?: 'random' | 'alphabetical';
    tooltipTerms: TooltipTerm[];
}

// 2. Raw Data Types
// --------------------------------------------------------
export type RawSheetRow = string[];
export type RawSheetData = RawSheetRow[];

export interface GoogleSheetsResponse {
    values: RawSheetData;
}

// 3. Parsed Data Models (GENERIC)
// --------------------------------------------------------
export interface GenericDataItem {
    id: string;
    link: string | null;
    metaData: MetaDataValue[];
    modalMetaData: MetaDataValue[];
    modalTitle: string;
    title: string;
}

export interface MetaDataValue {
    anchorText?: string;
    ariaLabel?: string;
    columnIndex: number;
    format?: string;
    label?: string;
    labelSegments?: RichTextSegment[];
    linkType?: string;
    value: string;
}

export interface FilterItemDef {
    label: string;
    segments?: RichTextSegment[];
    value: string;
}

export type ParsedItem = GenericDataItem;

// 4. Filter Types
// --------------------------------------------------------
export type FilterOptions = Record<string, FilterGroupDef>;
export type ActiveFilters = Record<string, FilterItemDef[]>;
export interface FilterGroupDef {
    items: FilterItemDef[];
    targetColumns: number[];
    operator?: 'any' | 'all';
}

// 5. Application State
// --------------------------------------------------------
export interface AppState {
    activeFilters: ActiveFilters;
    availableFilters: FilterOptions;
    config: AppConfig;
    currentPage: number;
    error: string | null;
    filteredData: ParsedItem[];
    isLoading: boolean;
    lastFocusedElement: HTMLElement | null;
    rawData: ParsedItem[];
    searchQuery: string;
    totalPages: number;
}