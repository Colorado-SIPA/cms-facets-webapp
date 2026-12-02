# Google Sheets Facets

This custom HTML element uses a Google Sheet as a database to create a faceted search interface capable of filtering the displayed results.

Built with TypeScript and Vite, the contents of this custom element are completely encapsulated using the [Shadow DOM](https://developer.mozilla.org/en-US/docs/Web/API/Web_components/Using_shadow_DOM), meaning its styles will never conflict with the parent website. It is configured entirely through declarative HTML elements, with no JavaScript required by the end user.

See the [live demo](https://components.sf-prod-uat.colorado.gov/google-sheets-faceted-search) in action.

## 🚀 Features

- **Google Sheets as a CMS:** Uses a publicly viewable Google Sheet as a data source for the UI cards.
- **Declarative HTML Configuration:** Define your filter taxonomies and card layouts directly in your HTML markup.
- **Shadow DOM Encapsulation:** 100% protected CSS. The parent website's styles cannot break the app.
- **Optimized & Minified:** The entire app is 34KB (9.5 kB gzipped) of highly optimized JavaScript / CSS in one production ready bundle.

## ⚡ Quick Start

The app can be run in any environment that supports HTML/CSS/JS. 

Follow the steps below to configure the app:

### 1. 📊 Google Sheets Configuration

This app requires a Google Sheet as a backend data source.

- Ensure that the sheet is shared as public (i.e. *File > Share > Share with Others > Anyone with the Link*)
- Gather the following information, which will be needed when we create the custom HTML element:
    - The ID of your Google Sheet from the URL:
        - e.g. `https://docs.google.com/spreadsheets/d/[YOUR-ID-HERE]/edit?gid=0#gid=0`
    - Name of the sheet tab within the spreadsheet where your content will come from (e.g. "Sheet 1")
    - Column numbers (zero-indexed) for each data cell that you want to display in the cards

### 2. 💻 Script Installation

Simply add the script to any webpage:

```html
<script type="module" src="https://cdn.jsdelivr.net/gh/Colorado-SIPA/cms-facets-webapp@v1.1.0/dist/js/sheets-facets.js" integrity="sha384-boPZLOj6LcNB4MxmYBLbIkA0czpsoCnltEj3GXpXkz88lv1oq24BZ1O8G5wHxaz/" crossorigin="anonymous"></script>
```

The script can appear before or after the HTML element (`<sheets-facets>`), but the best practice is to put it in the `<head>` or as close as possible.

### 3. 🏗️ Add the App Element

Add a `<sheets-facets>` element where you want the app to appear on the page, using the sheet ID and tab name from step 1:

```html
<sheets-facets sheet-id="YOUR_GOOGLE_SHEET_ID" sheet-name="Resources" hidden>
    <!-- Steps 4 and 5 go here -->
</sheets-facets>
```

The `hidden` attribute keeps the page from briefly showing unstyled content while the app loads. The app removes it once it is ready.

Everything inside `<sheets-facets>` is configuration. It tells the app which spreadsheet columns to show and how, and is never displayed itself.

The rest of this guide uses a `Resources` tab with the columns below. Column numbers start at `0`, and the first row is treated as headers.

| Column | Header | Example value |
|---|---|---|
| `0` | Organization | Sunny Peak Energy Co-op |
| `1` | Website | www.example.org |
| `2` | Area of Work | Adaptation, Mitigation |
| `3` | Counties Served | Adams, Boulder, Denver |
| `4` | Email | info@example.org |

### 4. 🗂️ Design the Cards

Each row in the sheet becomes a card. Describe the card once, inside `<search-results>`:

```html
<search-results>
    <card-layout>
        <card-title column="0"></card-title>
        <card-body>
            <card-content column="2" label="Area of Work"></card-content>
            <card-content column="3" label="Counties Served"></card-content>
            <card-content column="4" label="Email"></card-content>
        </card-body>
    </card-layout>
</search-results>
```

- `<card-title>` sets the column used for each card's heading.
- Each `<card-content>` adds one field to the card, in the order written. The `label` is shown in bold before the value (e.g. "**Area of Work:** Adaptation, Mitigation"). Empty cells show "Not available".

### 5. 🔎 Add Filters

Filters appear in a sidebar as groups of checkboxes, along with a keyword search box. Add them inside `<search-filters>`:

```html
<search-filters>
    <filter-group cols="2">
        <filter-title>Area of Work</filter-title>
        <filter-item>Adaptation</filter-item>
        <filter-item>Equitable Transition</filter-item>
        <filter-item>Mitigation</filter-item>
    </filter-group>
    <filter-group cols="3">
        <filter-title>Counties Served</filter-title>
        <filter-item>Adams</filter-item>
        <filter-item>Boulder</filter-item>
        <filter-item>Denver</filter-item>
    </filter-group>
</search-filters>
```

- Each `<filter-group>` is a set of checkboxes, headed by its `<filter-title>`.
- Each `<filter-item>` is one checkbox. A card matches when the column in `cols` contains the item's text anywhere in the cell. Capitalization is ignored.
- The `cols` column must also be displayed by a `<card-content>` (or a [`<modal-content>`](docs/html-reference.md#modal-content-required)). Columns that are not displayed cannot be filtered.
- Within a group, a card must match **any** of the checked items. Across groups, it must match **every** group that has an item checked.
- The keyword search box searches the title and every field shown on the cards and in the modal.

Filters are optional. Without `<search-filters>`, the cards fill the page and there is no sidebar or search box.

### ✅ Complete Example

Put together, with the script from step 2 on the page:

```html
<sheets-facets sheet-id="YOUR_GOOGLE_SHEET_ID" sheet-name="Resources" hidden>
    <search-filters>
        <filter-group cols="2">
            <filter-title>Area of Work</filter-title>
            <filter-item>Adaptation</filter-item>
            <filter-item>Equitable Transition</filter-item>
            <filter-item>Mitigation</filter-item>
        </filter-group>
        <filter-group cols="3">
            <filter-title>Counties Served</filter-title>
            <filter-item>Adams</filter-item>
            <filter-item>Boulder</filter-item>
            <filter-item>Denver</filter-item>
        </filter-group>
    </search-filters>

    <search-results>
        <card-layout>
            <card-title column="0"></card-title>
            <card-body>
                <card-content column="2" label="Area of Work"></card-content>
                <card-content column="3" label="Counties Served"></card-content>
                <card-content column="4" label="Email"></card-content>
            </card-body>
        </card-layout>
    </search-results>
</sheets-facets>
```

## 📖 HTML Reference

Every element and attribute is documented in the [HTML Reference](docs/html-reference.md). 

Common next steps:

| To… | See |
|---|---|
| Link each card's title to a website from the sheet | [`<card-link>`](docs/html-reference.md#card-link-optional) |
| Show comma-separated values as pills or a bulleted list | [`format`](docs/html-reference.md#card-content-required) on `<card-content>` |
| Turn emails, phone numbers, and websites into links | [`link-type`](docs/html-reference.md#card-content-required) on `<card-content>` |
| Add a button that opens a pop-up window with more details | [Modal Window](docs/html-reference.md#modal-window-html) |
| Filter a column whose values differ from the checkbox text (e.g. a "Yes" / "No" column) | [`value`](docs/html-reference.md#filter-item) on `<filter-item>` |
| Show only cards that match every checked item in a group | [`match="all"`](docs/html-reference.md#filter-group) on `<filter-group>` |
| Connect filters to columns by label instead of `cols` | [Implicit Filter Association](docs/html-reference.md#filter-group) |
| Change the results per page, number of card columns, sort order, or language | [`<sheets-facets>`](docs/html-reference.md#sheets-facets) attributes |
| Explain acronyms and other terms with tooltips | [`<tooltip-text>`](docs/html-reference.md#tooltip-text) and [`<tooltip-glossary>`](docs/html-reference.md#tooltip-glossary) |

## Project Architecture

### Fetching Google Sheets Data

This app does not use the official Google Sheets API, allowing us to bypass using the heavy REST API, which would require an API key to be either served over a secure backend server or transmitted via JavaScript for all to see (and steal or abuse).

Instead, we are using the Google Visualization API. (e.g. `https://docs.google.com/spreadsheets/d/[SHEET-ID-HERE]/gviz/tq?tqx=out:csv`). The visualization API is an older, undocumented endpoint that Google uses internally to draw charts and graphs. By adding `tqx=out:csv` to the end of the URL, we are telling Google to format the output as a CSV.

The benefits of this approach include:

- Instant real time updates
- Targeting by sheet name
- A SQL like [query language](https://developers.google.com/chart/interactive/docs/querylanguage)
- High threshold for Google rate limiters

The tradeoff is that this endpoint is intended to specifically to power Google Charts. It is not an officially documented public REST API. While millions of web apps rely on it and Google is highly unlikely to turn it off without warning, **_there is no official SLA for enterprise apps_**.

## 🛠️ Local Development

If you want to develop the project, you will need Node.js installed.

### Installation

Clone the repository and install the Vite dependencies:

```bash
npm install
```

### Running the Dev Server

Start the local Vite development server with hot-module replacement (HMR):

```bash
npm run dev
```

### Building for Production

Compile the TypeScript and minify the CSS/HTML into the `dist/` folder for deployment:

```bash
npm run build
```