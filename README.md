<div align="center" id="top">
  <img src=".github/assets/cover.png" width="900" alt="Pivot Table" />

  <a href="https://fragiola.com/pivot-table/examples">Demo</a> &#xa0; | &#xa0; <a href="https://fragiola.com/pivot-table/docs/getting-started/introduction">Docs</a> &#xa0; | &#xa0; <a href="https://www.npmjs.com/package/@fragiola/pivot-table">npm</a>
</div>

<div align="center">
  <h1>Pivot Table</h1>
  <h3>Accessible pivot tables for React, Vue and Angular: all the behaviour, none of the CSS.</h3>
</div>

<p align="center">
  <a href="https://github.com/fragiola/pivot-table/fork" target="_blank">
    <img src="https://img.shields.io/github/forks/fragiola/pivot-table?" alt="Badge showing the total of project forks"/>
  </a>

  <a href="https://github.com/fragiola/pivot-table/stargazers" target="_blank">
    <img src="https://img.shields.io/github/stars/fragiola/pivot-table?" alt="Badge showing the total of project stars"/>
  </a>

  <a href="https://github.com/fragiola/pivot-table/commits/main" target="_blank">
    <img src="https://img.shields.io/github/commit-activity/m/fragiola/pivot-table?" alt="Badge showing average commit frequency per month"/>
  </a>

  <a href="https://github.com/fragiola/pivot-table/commits/main" target="_blank">
    <img src="https://img.shields.io/github/last-commit/fragiola/pivot-table?" alt="Badge showing when the last commit was made"/>
  </a>

  <a href="https://github.com/fragiola/pivot-table/issues" target="_blank">
    <img src="https://img.shields.io/github/issues/fragiola/pivot-table?" alt="Badge showing the total of project issues"/>
  </a>

  <a href="https://github.com/fragiola/pivot-table/pulls" target="_blank">
    <img src="https://img.shields.io/github/issues-pr/fragiola/pivot-table?" alt="Badge showing the total of project pull-requests"/>
  </a>

  <a href="https://www.npmjs.com/package/@fragiola/pivot-table" target="_blank">
    <img src="https://img.shields.io/npm/v/@fragiola/pivot-table?color=cb3837" alt="Badge showing the published package version"/>
  </a>

  <a href="https://www.npmjs.com/package/@fragiola/pivot-table" target="_blank">
    <img src="https://img.shields.io/npm/dm/@fragiola/pivot-table?color=cb3837" alt="Badge showing the package downloads per month"/>
  </a>

  <a href="https://github.com/fragiola/pivot-table/blob/main/LICENSE" target="_blank">
    <img src="https://img.shields.io/github/license/fragiola/pivot-table?color=f85149" alt="Badge showing project license type"/>
  </a>
</p>

<p align="center">
  <a href="#dart-about">About</a> &#xa0; | &#xa0;
  <a href="#sparkles-features">Features</a> &#xa0; | &#xa0;
  <a href="#package-packages">Packages</a> &#xa0; | &#xa0;
  <a href="#inbox_tray-installation">Installation</a> &#xa0; | &#xa0;
  <a href="#wrench-usage">Usage</a> &#xa0; | &#xa0;
  <a href="https://fragiola.com/pivot-table/docs/getting-started/introduction">Docs</a> &#xa0; | &#xa0;
  <a href="#hammer_and_wrench-development">Development</a> &#xa0; | &#xa0;
  <a href="#memo-license">License</a>
</p>

## :dart: About ##

The sales report of a dashboard, the summary under a data grid, the cross-tab of an analytics tool: all of them summarize a flat data set by grouping it into rows and columns. **Most pivot table widgets ship their own menus, selects, number formats and CSS, and bending them to your product costs more than the table itself.** 😩

**Pivot Table is a headless, accessible pivot table.** Drag attributes into rows and columns, aggregate values (count, sum, average, median, fractions of totals, ...), filter attribute values, sort, and read subtotals and grand totals. It ships the computation, the commands and the accessibility as composable primitives and part hooks for React, Vue and Angular, and no CSS, icons, text, number formats, menus or buttons. The state is exposed as `data-*` attributes and ARIA, so Tailwind, plain CSS, CSS modules or CSS-in-JS all work. 🎨

**The configuration is a versioned JSON document, and every change is a command with a JSON Schema**, run through your middleware. The same commands drive the table from a click, a server or an AI assistant. 🤖

&#xa0;

https://github.com/user-attachments/assets/0a41bb0c-9c27-477a-8af7-23348eb85d72

## :sparkles: Features ##

- :page_facing_up: **A configuration as data**: rows, columns, values, filters, orders, collapsed groups and totals in one versioned JSON document, loaded and saved as is.

- :evergreen_tree: **Row and column trees**: subtotals at every level, grand totals and several values side by side, laid out as a tree or as columns.

- :abacus: **Aggregators**: counts, sums, averages, extremes, fractions of the total, row or column, statistics on their own entry, and your own as plain specs.

- :mag: **Filters, orders and drill-down**: keep or leave out a field's values, order by key, list or value, and open the records behind any cell.

- :control_knobs: **Every change a command**: run it from a click, a key, a server or an assistant, ask first whether it would succeed, or veto it with middleware.

- :zap: **A staged computation**: indexing, grouping, aggregation and ordering run only when their inputs change, and each cell renders only when its value does.

- :wheelchair: **Keyboard and accessibility**: one tab stop, a treegrid the arrows expand and collapse, announcements as data, and right-to-left layouts.

- :point_up_2: **Drag and drop and virtualization**: fields moved between the areas by pointer or keyboard, and row and column windows for large tables, each opt-in.

- :fire: **Heatmaps, derived fields and export**: colour cells by their place on a scale, group by a date's year or a number's range, and write the table as CSV, TSV or JSON.

- :art: **Your controls**: part hooks wire your own filter menus, aggregator selects and collapse toggles, and values come out as numbers for you to format with `Intl`.

## :package: Packages ##

| Package | Description | Version |
| --- | --- | --- |
| [`@fragiola/pivot-table`](packages/core) | Framework-free core: the pivot document, the model and its commands, the computation, the engine, the opt-in features and the `/derive` and `/export` helpers. | <img src="https://img.shields.io/npm/v/@fragiola/pivot-table?color=cb3837" alt="@fragiola/pivot-table version"/> |
| [`@fragiola/pivot-table-react`](packages/react) | Composable React 19 primitives and part hooks over the core, with the core re-exported. | <img src="https://img.shields.io/npm/v/@fragiola/pivot-table-react?color=cb3837" alt="@fragiola/pivot-table-react version"/> |
| [`@fragiola/pivot-table-vue`](packages/vue) | Composable Vue 3.5 components and composables over the core, with the core re-exported. | <img src="https://img.shields.io/npm/v/@fragiola/pivot-table-vue?color=cb3837" alt="@fragiola/pivot-table-vue version"/> |
| [`@fragiola/pivot-table-angular`](packages/angular) | Standalone, zoneless Angular 22 directives over the core, with the core re-exported. | <img src="https://img.shields.io/npm/v/@fragiola/pivot-table-angular?color=cb3837" alt="@fragiola/pivot-table-angular version"/> |

## :inbox_tray: Installation ##

An app installs one package, the one for its framework: it brings the whole core with it.

```bash
# React
$ pnpm add @fragiola/pivot-table-react

# Vue
$ pnpm add @fragiola/pivot-table-vue

# Angular
$ pnpm add @fragiola/pivot-table-angular
```

* Peer dependencies: `react` and `react-dom` ^19, `vue` ^3.5, or `@angular/core` ^22 (standalone, zoneless directives: no `NgModule`, no zone.js);
* Every package is ESM only, with no other runtime dependency, and there is no stylesheet to import;
* The model needs no DOM: it loads a configuration, computes the table and answers every read in Node, in a test or on a server.

## :wrench: Usage ##

Records are plain objects, the configuration says which fields group the rows and the columns and which values fill the cells. You render each row and its parts; the labels and the number format are yours.

```tsx
import {
  type BodyRow,
  type CellState,
  type GridCell,
  type HeaderCellState,
  PivotTable,
  type PivotTableDocumentJson,
} from "@fragiola/pivot-table-react";

const sales = [
  { region: "Europe", country: "France", year: 2024, revenue: 1200 },
  { region: "Europe", country: "Spain", year: 2024, revenue: 800 },
  { region: "Americas", country: "Brazil", year: 2025, revenue: 950 },
];

// Revenue by region and country down the rows, by year across the columns.
const config: PivotTableDocumentJson = {
  version: 1,
  rows: ["region", "country"],
  cols: ["year"],
  values: [{ id: "revenue", aggregator: "sum", fields: ["revenue"] }],
};

export function SalesReport() {
  return (
    <PivotTable.Root defaultConfig={config} records={sales}>
      <PivotTable.Table aria-label="Revenue by region and year">
        <PivotTable.Head>
          <PivotTable.Cols>{renderHeadRow}</PivotTable.Cols>
        </PivotTable.Head>
        <PivotTable.Body>
          <PivotTable.Rows>{renderBodyRow}</PivotTable.Rows>
        </PivotTable.Body>
      </PivotTable.Table>
    </PivotTable.Root>
  );
}

// Module functions: stable, so each is called again only for a row or a cell that changed.
function renderHeadRow(rowIndex: number) {
  return <PivotTable.Row rowIndex={rowIndex}>{renderCell}</PivotTable.Row>;
}

function renderBodyRow(row: BodyRow) {
  return <PivotTable.Row rowIndex={row.rowIndex}>{renderCell}</PivotTable.Row>;
}

function renderCell(cell: GridCell) {
  if (cell.part === "corner") return <PivotTable.Corner />;
  if (cell.part === "header-cell") return <PivotTable.HeaderCell cell={cell}>{renderHeader}</PivotTable.HeaderCell>;
  return <PivotTable.Cell cell={cell}>{renderValue}</PivotTable.Cell>;
}

const money = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });

function renderHeader(state: HeaderCellState) {
  if (state.kind === "total") return "Total";
  if (state.kind === "value") return "Revenue";
  const name = String(state.key.at(-1) ?? "Not set");
  return state.kind === "subtotal" ? `${name} total` : name;
}

function renderValue(state: CellState) {
  return typeof state.value === "number" ? money.format(state.value) : "";
}
```

The same table in Vue and Angular, collapse toggles, the styling guides and the full API are in the [documentation](https://fragiola.com/pivot-table/docs/getting-started/introduction). Every example runs live on [fragiola.com](https://fragiola.com/pivot-table/examples).

## :hammer_and_wrench: Development ##

Requires [Node](https://nodejs.org) 24 or newer and [pnpm](https://pnpm.io) 12.

```bash
# Clone this project
$ git clone https://github.com/fragiola/pivot-table

# Access
$ cd pivot-table

# Install dependencies
$ pnpm install

# Playground on http://localhost:5173: every example live
$ pnpm dev

# Lint + format, the source layout, and the generated command reference is up to date
$ pnpm check
$ pnpm typecheck

# Unit and component tests
$ pnpm test

# Build every package
$ pnpm build

# The packed packages: publint, attw and a smoke app per adapter
$ pnpm check:package

# End-to-end tests (Playwright)
$ pnpm e2e
```

Releases go to npm through Changesets and npm trusted publishing ([docs/releasing.md](docs/releasing.md)).

Contributors and agents: read [AGENTS.md](AGENTS.md) first.

## :memo: License ##

This project is licensed under the MIT License. For more details, please refer to the [LICENSE](LICENSE) file.


Made with :heart: by <a href="https://github.com/fragiola" target="_blank">Fragiola</a>

&#xa0;

<a href="#top">Back to top</a>
