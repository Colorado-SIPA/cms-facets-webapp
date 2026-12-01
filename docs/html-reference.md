# HTML Reference

Every element and attribute that configures the `<sheets-facets>` app. New to the app? Start with the [Quick Start](../README.md#-quick-start) in the README.

## Contents

- [Main Structure](#main-structure-html)
- [Search Filters](#search-filters-html)
- [Search Results and UI Cards](#search-results-and-ui-cards-html)
- [Modal Window](#modal-window-html)
- [Tooltips](#tooltips-html)

## Main Structure HTML

### `<sheets-facets>`
- **Description:** The wrapper for the entire app.
- **Attributes:**
    - `sheet-id`: (Required) The unique ID found in your Google Sheet's URL.
    - `sheet-name`: (Required) The exact name of the tab in the spreadsheet containing your data.
    - `columns`: (Optional) Sets the number of columns for search results. 
        - ***Values accepted:*** A number between 1&ndash;4.
        - ***Default value:*** `3`
        - ***Note:*** Implementations that use more succinct anchor text can use a higher number of columns, while longer strings of verbose text will benefit from fewer columns.
    - `hidden`: (Optional) Prevents the flash of unstyled content, which is common with custom elements.
        - ***Note:*** This is a boolean attribute that does not accept a value
    - `items-per-page`: (Optional) The number of results to display before paginating.
        - ***Values accepted:*** Any number that is less than the total number of entries.
        - ***Default value:*** `20`
    - `lang`: (Optional) Sets the language using [ISO 639 language codes](https://en.wikipedia.org/wiki/List_of_ISO_639_language_codes). Changing this value will translate the UI according to the entries in the [i18n.ts](../src/i18n.ts) file.
        - ***Values accepted:***: `en` or `es` currently.
        - ***Default value:*** `en`
        - ***Note:*** Additional languages can be added via the [i18n.ts](../src/i18n.ts) file.
    - `sort`: Allows the spreadsheet rows to be re-sorted before displaying
        - ***Values accepted:*** 
            - `random`: Randomizes the sort order of the spreadsheet rows
            - `alphabetical`: Sorts the rows alphabetically based on the value in the very first cell (Index 0) of your Google Sheet
        - ***Default value:*** None. Spreadsheet rows are sorted in the same order they appear in the host document.

## Search Filters HTML

### `<search-filters>`
- **Description:** The wrapper for the checkbox filters that appear in the left sidebar.
- **Attributes:** None

### `<filter-group>`
- **Description:** Establishes a collection of grouped checkbox inputs that function as filters on the content.
- **Attributes:**
    - `cols`: (Optional) Specifies the column numbers from the Google spreadsheet to search. This is the most straightforward way to configure columns that will be searched.
        - ***Values accepted:*** Any number that represents a valid column in the Google Sheet. Multiple comma separated values are allowed. Note that columns are zero indexed.
        - ***Default value:*** None. Filters are associated with columns by matching labels instead (see [Implicit Filter Association](#filter-group) below).
        - ***Note:*** The column must also be displayed by a `<card-content>` or `<modal-content>` element. Columns that are not displayed cannot be filtered.
    - `match`: (Optional) Determines how search results are filtered when multiple checkboxes are selected.
        - ***Values accepted:*** 
            - `any`: returns entries that have at least one filter matching (e.g. filter_1 OR filter_2)
            - `all`: requires that each filter applied be matched for an entry to be returned (e.g. filter_1 AND filter_2)
        - ***Default value:*** `any`
- **Implicit Filter Association:**<br> 
    When the `cols` attribute is omitted, the app implicitly tries to associate filters based on matching names.
    + **Single filter on a column:**<br>
    Each `<filter-item>` looks for a `<card-content>` or `<modal-content>` element whose `label` matches its own text.
    ```html
    <search-filters>
        <filter-group>
            <filter-title>...</filter-title>
            <!-- filter-item text matches the value of a label -->
            <filter-item>Service In Spanish</filter-item>
        </filter-group>
    </search-filters>

    <!-- define the UI card layout -->
    <search-results>
        <card-layout>
            <card-title column="0"></card-title>
            <card-body>
                <!-- the above filter item will match against this column -->
                <card-content column="4" label="Service in Spanish"></card-content>
            </card-body>
        </card-layout>
    </search-results>
    ```
    + **Multiple filters on a column:**<br>
    If the `<filter-title>` text matches a `label` attribute value, every `<filter-item>` in the `<filter-group>` searches the column associated with that `<card-content>` or `<modal-content>` where the match occurred.
    ```html
    <search-filters>
        <filter-group>
            <!-- filter-title text matches the value of a label -->
            <filter-title>Services Offered</filter-title>
            <filter-item>...</filter-item>
            <filter-item>...</filter-item>
        </filter-group>
    </search-filters>

    <search-results>
        <card-layout>
            <card-title column="0"></card-title>
            <card-body>
                <!-- all filter items above will match against this column -->
                <card-content column="8" label="Services Offered"></card-content>
            </card-body>
        </card-layout>
    </search-results>
    ```
    + **Order of Operations:**
        1. `<filter-title>` text is searched against `<card-content>` labels
        2. `<filter-title>` text is searched against `<modal-content>` labels
        3. `<filter-item>` text is searched against `<card-content>` labels
        4. `<filter-item>` text is searched against `<modal-content>` labels
        

### `<filter-title>`
- **Description:** Creates the visible title for the checkbox filter group.
- **Attributes:** None
- **Usage:** Text in this element can be used to create dynamic filter associations with `<card-content>` and `<modal-content>` elements. See the described behavior above.

### `<filter-item>`
- **Description:** A keyword or keyphrase that will be searched for. It will also be used to create the checkbox label on the filter.
- **Attributes:** 
    - `value`: (Optional) Defines the text string to search for when filtering search results. This is especially useful when the text in your column is different from the text used as the filter label.
        - ***Values accepted:*** Any string of characters
        - ***Default value:*** None. If omitted, the exact text inside the element will be searched (case insensitive).
- **Tooltips:** The text may include one or more [`<tooltip-text>`](#tooltip-text) elements. The tooltip text is never searched; only the visible text is (e.g. `HEAR Single-Family` below). A wrapped term (e.g. `HEAR` in `<tooltip-text content="...">HEAR</tooltip-text>`) also gets the same tooltip wherever it appears in card and modal values.
    ```html
    <filter-item>
        HEAR Single-Family
        <tooltip-text content="Home Electrification and Appliance Rebates" icon></tooltip-text>
    </filter-item>
    ```


## Search Results and UI Cards HTML

### `<search-results>` (required)
- **Description:** The wrapper for the card and modal layouts.
- **Attributes:** None

### `<card-layout>` (required)
- **Description:** Defines the layout of each UI card and the mappings to the Google Sheet columns where the data will come from.
- **Attributes:** None

### `<card-link>` (optional)
- **Description:** Defines a column in the Google Sheet that contains a fully formed URL to be used for the linked title.
- **Attributes:**
    - `column`: (Required) The zero-indexed column number from the Google spreadsheet where the data will be pulled from.
        - ***Values accepted:*** Any number that represents a valid column in the Google Sheet.
        - ***Default value:*** None. If this element is omitted, the card title will not be linked.

### `<card-title>` (required)
- **Description:** Defines a column in the Google Sheet that contains the text to use for the linked title.
- **Attributes:**
    - `column`: (Required) The zero-indexed column number from the Google spreadsheet where the data will be pulled from.
        - ***Values accepted:*** Any number that represents a valid column in the Google Sheet.
        - ***Default value:*** None. If this element is omitted, the card title will display "Not Available."

### `<card-body>` (required)
- **Description:** The wrapper for the content section on the search results UI cards.
- **Attributes:** None

### `<card-content>` (required)
- **Description:** Defines a content section to be fetched from a specific column in the Google Sheet. Multiple instances may be used to display values from different columns.
- **Attributes:**
    - `column`: (Required) The zero-indexed column number from the spreadsheet.
        - ***Values accepted:*** Any number that represents a valid column in the Google Sheet.
        - ***Default value:*** None. If this attribute is omitted, the content will not be displayed.
    - `format`: (Optional) Controls the visual formatting of the data.
        - ***Values accepted:*** 
            - `list`: Parses comma separated data into a standard bulleted list.
            - `pills`: Parses comma separated data into individual UI chips.
        - ***Default value:*** None. If this attribute is omitted, the content will be displayed as plain text.
    - `label`: (Optional) If provided, this text will be displayed as bold text with a colon prior to the displaying of the content.
        - ***Values accepted:*** Any string of characters that does not include the double quote character (`"`).
        - ***Default value:*** None. If this attribute is omitted, the content will be displayed without a label.
        - ***Note:*** The label can also be written as child content of the element, which allows the label to include [`<tooltip-text>`](#tooltip-text) elements. If both are provided, the child content is displayed and the `label` attribute is used for filter matching.
            ```html
            <card-content column="7">
                <tooltip-text content="Home Electrification and Appliance Rebates">HEAR</tooltip-text> Programs
            </card-content>
            ```

- **Hyperlink Attributes**:
    - `link-type`: (Optional) Transforms the content into an actionable HTML link. 
        - ***Values accepted:*** 
            - `web`: Creates a standard HTTP web link. Requires a URL.
            - `mailto`: Creates an link to send an email. Requires an email address.
            - `tel`: Creates a link to dial a phone number. Requires a valid USA phone number.
        - ***Default value:*** None. If this attribute is omitted, the content will be displayed as plain text.
    - `anchor-text` (Optional) The visible anchor text that will be used for the hyperlink.
        - ***Dependencies:*** Requires the `link-type` attribute to be set to a valid value.
        - ***Values accepted:*** Any string of characters that does not include the double quote character (`"`).
        - ***Default value:*** None. If this attribute is omitted, the content from the spreadsheet cell will be displayed.
        - ***Shortcodes:*** The `anchor-text` attribute accepts two possible shortcode values:
            - `[[TITLE]]`: Displays the value of the spreadsheet cell referenced by the `card-title` element via the `column` attribute.
            - `[[COLUMN_VALUE]]`: Displays the contents of the spreadsheet cell referenced by the `card-content` element via the `column` attribute.
            - NOTE: Shortcodes can be used in conjunction with static text to create more useful anchor text (e.g. `Send an email to [[TITLE]]`)
    - `aria-label` (Optional) When provided, an `aria-label` attribute will be passed through to the `<a>` element.
        - ***Dependencies:*** Requires the `link-type` attribute to be set to a valid value.
        - ***Values accepted:*** Any string of characters that does not include the double quote character (`"`). Note that it is best practice for the `aria-label` to begin with the same text that is visually presented.
        - ***Default value:*** None. If this attribute is omitted, the `aria-label` attribute will not be added.
        - ***Shortcodes:*** The `aria-label` attribute accepts two possible shortcode values:
            - `[[TITLE]]`: Displays the value of the spreadsheet cell referenced by the `card-title` element via the `column` attribute.
            - `[[COLUMN_VALUE]]`: Displays the contents of the spreadsheet cell referenced by the `card-content` element via the `column` attribute.
            - NOTE: Shortcodes can be used in conjunction with static text to create more useful anchor text (e.g. `Send an email to [[TITLE]]`)

### `<card-action>` (optional)
- **Description:** Creates a button at the bottom of the card used to interact with the entry.
- **Attributes:**
    - `trigger`: (Required) Determines the action of the button.
        - ***Values accepted:*** 
            - `modal`: Opens a dialog element containing additional details
        - ***Default value:*** None. If this attribute is omitted, the button will not render.


## Modal Window HTML

NOTE: The modal window is only available if the `<card-action>` element is placed within `<card-layout>`.

The use of a modal is completely optional but highly encouraged when the number of data fields exceeds what can reasonably be displayed on the cards.

### `<modal-layout>` (optional)
- **Description:** The wrapper for defining the structure and content of the pop-up details dialog.
- **Attributes:** None

### `<modal-header>` (optional)
- **Description:** Structural wrapper for the modal title, which will be announced to screen readers upon opening.
- **Attributes:** None

### `<modal-title>` (optional)
- **Description:** Defines the column in the Google Sheet that contains the text to use for the primary modal heading (`<h2>`). If omitted, it will fall back to the `<card-title>` mapping.
- **Attributes:**
    - `column`: (Required) The zero-indexed column number from the spreadsheet.
        - ***Values accepted:*** Any number that represents a valid column in the Google Sheet.
        - ***Default value:*** None. If this attribute or the element is omitted, then the `<card-title>` element will be used to provide a title on the modal window

### `<modal-body>` (required)
- **Description:** Structural wrappers for the body content of the modal.
- **Attributes:** None

### `<modal-content>` (required)
- **Description:** Defines a content section to be fetched from a specific column in the Google Sheet. Multiple instances may be used to display values from different columns.
- **Attributes:**
    - `column`: (Required) The zero-indexed column number from the spreadsheet.
        - ***Values accepted:*** Any number that represents a valid column in the Google Sheet.
        - ***Default value:*** None. If this attribute is omitted, the content will not display.
    - `format`: (Optional) Controls the visual formatting of the data.
        - ***Values accepted:*** 
            - `pills`: Parses comma separated data into individual UI chips.
        - ***Default value:*** None. If this attribute is omitted, the content will be displayed as plain text.
    - `label`: (Optional) If provided, this text will be displayed as bold text with a colon prior to the displaying of the content.
        - ***Values accepted:*** Any string
        - ***Default value:*** None. If this attribute is omitted, the content will be displayed without a label.
        - ***Note:*** The label can also be written as child content of the element, which allows the label to include [`<tooltip-text>`](#tooltip-text) elements. If both are provided, the child content is displayed and the `label` attribute is used for filter matching.
            ```html
            <modal-content column="7">
                <tooltip-text content="Home Electrification and Appliance Rebates">HEAR</tooltip-text> Programs
            </modal-content>
            ```
    - ***NOTE:*** When the `cols` attribute is omitted from a `<filter-group>` element, the filter engine looks for a `<modal-content>` with a `label` attribute that matches the `<filter-item>` innerText. If found, the filters will be associated with the `<modal-content>`.

- **Hyperlink Attributes**:
    - `link-type`: (Optional) Transforms the content into an actionable HTML link.
        - ***Values accepted:*** 
            - `web`: Creates a standard HTTP web link. Requires a URL.
            - `mailto`: Creates an link to send an email. Requires an email address.
            - `tel`: Creates a link to dial a phone number. Requires a valid USA phone number.
        - ***Default value:*** None. If this attribute is omitted, the content will be displayed as plain text.
    - `anchor-text` (Optional) The visible anchor text that will be used for the hyperlink.
        - ***Dependencies:*** Requires the `link-type` attribute to be set to a valid value.
        - ***Values accepted:*** Any string of characters that does not include the double quote character (`"`).
        - ***Default value:*** None. If this attribute is omitted, the content from the spreadsheet cell will be displayed.
        - ***Shortcodes:*** The `anchor-text` attribute accepts two possible shortcode values:
            - `[[TITLE]]`: Displays the value of the spreadsheet cell referenced by the `modal-title` element via the `column` attribute.
            - `[[COLUMN_VALUE]]`: Displays the contents of the spreadsheet cell referenced by the `modal-content` element via the `column` attribute.
            - NOTE: Shortcodes can be used in conjunction with static text to create more useful anchor text (e.g. `Send an email to [[TITLE]]`)
    - `aria-label` (Optional) When provided, an `aria-label` attribute will be passed through to the `<a>` element.
        - ***Dependencies:*** Requires the `link-type` attribute to be set to a valid value.
        - ***Values accepted:*** Any string of characters that does not include the double quote character (`"`). Note that it is best practice for the `aria-label` to begin with the same text that is visually presented.
        - ***Default value:*** None. If this attribute is omitted, the `aria-label` attribute will not be added.
        - ***Shortcodes:*** The `aria-label` attribute accepts two possible shortcode values:
            - `[[TITLE]]`: Displays the value of the spreadsheet cell referenced by the `modal-title` element via the `column` attribute. If a `modal-title` is not provided, then the `card-title` will be used as a fallback.
            - `[[COLUMN_VALUE]]`: Displays the contents of the spreadsheet cell referenced by the `modal-content` element via the `column` attribute.
            - NOTE: Shortcodes can be used in conjunction with static text to create more useful anchor text (e.g. `Send an email to [[TITLE]]`)


## Tooltips HTML

### `<tooltip-text>`
- **Description:** Wraps a term (such as an acronym) so that it displays an accessible tooltip with additional information. By default the term itself becomes the tooltip trigger. With the `icon` attribute, a question mark icon is used as the trigger instead.
- **Allowed in:** `<filter-item>`, [`<tooltip-glossary>`](#tooltip-glossary), and in the child content used as the label of `<card-content>` and `<modal-content>`.
- **Terms in card and modal values:** Every `<tooltip-text>` that wraps text also defines that text as a term. Wherever the term appears in a card or modal value (spreadsheet data), it is displayed as a tooltip trigger with the same tooltip, so a term only needs to be defined once. See [`<tooltip-glossary>`](#tooltip-glossary) for details.
- **Attributes:**
    - `content`: (Required) The text displayed in the tooltip.
        - ***Values accepted:*** Any string of characters that does not include the double quote character (`"`). HTML is not supported.
        - ***Default value:*** None. If omitted, the term is displayed as plain text with no tooltip.
    - `icon`: (Optional) Displays a circled question mark as the tooltip trigger instead of the wrapped term.
        - ***Values accepted:*** Boolean. Include the attribute (`icon`) to turn it on.
        - ***Default value:*** Off. The wrapped term is the trigger.
        - If the element wraps text, that text stays where it is as plain text, and the icon moves to the end. If there is more than one icon tooltip, the icons appear in source order.
        - In `<filter-item>`, the icon is placed at the end of the label.
        - In `<card-content>` and `<modal-content>`, the icon is placed after the value (e.g. "Service in Spanish: Yes (?)"). With `format="pills"` or `format="list"`, the value starts on its own line, so the icon is placed after the label instead (e.g. "Counties Served: (?)").
        - The element can also be left empty to add an icon without wrapping any text.
        - In `<card-content>` and `<modal-content>`, if the only child content is an empty icon tooltip, the `label` attribute (if any) is used as the label.
- **Example:**
    ```html
    <!-- The term is the trigger -->
    <filter-item>
        <tooltip-text content="Home Electrification and Appliance Rebates">HEAR</tooltip-text> Single-Family
    </filter-item>

    <card-content column="7">
        <tooltip-text content="Home Electrification and Appliance Rebates">HEAR</tooltip-text> Programs
    </card-content>

    <!-- An icon is the trigger. Displays as "HEAR Single-Family (?)" -->
    <filter-item>
        <tooltip-text icon content="Home Electrification and Appliance Rebates">HEAR</tooltip-text> Single-Family
    </filter-item>

    <!-- An icon added after the value. Displays as "Service in Spanish: Yes (?)" -->
    <modal-content column="4" label="Service in Spanish">
        <tooltip-text icon content="Staff can provide services in Spanish"></tooltip-text>
    </modal-content>
    ```
- **Accessibility:**
    - The trigger is a button, and the tooltip text is linked to it via `aria-describedby`, so screen readers announce it with the button.
        - A term trigger is shown with a dotted underline.
        - An icon trigger is named "More information about [wrapped text]" (e.g. "More information about HEAR"). When the element is empty, it is named after the card or modal label (e.g. "More information about Service in Spanish"), or "More information" in filters or when there is no label. Its clickable area is at least 24 by 24 pixels ([WCAG 2.5.8](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html)).
    - The tooltip appears on mouse hover and on keyboard focus, and can be toggled by clicking or tapping (for touch devices). It stays open while the pointer moves onto it, and can be dismissed with the `Escape` key or by clicking elsewhere ([WCAG 1.4.13](https://www.w3.org/WAI/WCAG22/Understanding/content-on-hover-or-focus.html)).
    - In filters, the checkbox's accessible name is the label text, including any term triggers but not icon triggers (e.g. "HEAR Single-Family"). Its description is the tooltip text. Clicking a trigger opens the tooltip, while clicking the rest of the label toggles the checkbox as usual.
    - Tooltips are rendered in the browser's top layer (via the [Popover API](https://developer.mozilla.org/en-US/docs/Web/API/Popover_API)), so they are never cut off by scrolling filter lists or the modal window.

### `<tooltip-glossary>`
- **Description:** (Optional) A place to define tooltip terms for card and modal values, without displaying them anywhere else. It contains only `<tooltip-text>` elements and is never displayed. Place it directly inside `<sheets-facets>`.
- **How terms are matched:**
    - Terms come from every `<tooltip-text>` that wraps text, wherever it is written: `<tooltip-glossary>`, `<filter-item>`, or a `<card-content>` / `<modal-content>` label. If the same term is defined more than once, the first definition in the HTML is used.
    - Matching is **case-sensitive** and on **whole words** only (e.g. `HEAR` matches "HEAR Single-Family" but not "hear" or "HEARING").
    - When terms overlap, the longest one is used (e.g. if both `HEAR` and `HEAR Single-Family` are defined, "HEAR Single-Family" uses the second).
    - Each term becomes a trigger once per value: once per pill with `format="pills"`, once per item with `format="list"`, and otherwise once per cell.
    - Terms are not matched inside links (`link-type`) or in labels; use `<tooltip-text>` directly in a label instead.
    - The tooltip text is never searched.
- **Example:**
    ```html
    <sheets-facets sheet-id="..." sheet-name="...">
        <tooltip-glossary>
            <tooltip-text content="Home Electrification and Appliance Rebates">HEAR</tooltip-text>
            <tooltip-text content="Heating, ventilation, and air conditioning">HVAC</tooltip-text>
        </tooltip-glossary>
        ...
    </sheets-facets>
    ```
