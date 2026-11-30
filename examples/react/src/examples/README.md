# Examples

Each folder is one example of the site's gallery (`fragiola.com/pivot-table/examples/<folder>`),
rendered alone by this app at `index.html?id=<folder>`.

```
src/examples/
  <slug>/index.tsx     the example (default export, "use client")
  <slug>/styles.ts     how it looks: one class string (or state function) per part
  <slug>/*.ts(x)       optional sibling files, shown in the code panel
  _kit/                shared demo content and app logic (the sales data set, the fields' words,
                       the number and date formats, the announcements in words, the undo
                       history, persistence); no pivot table assembly, no styles
```

What every framework's examples share, and no reader copies, lives once in `examples/shared`
(`examples-shared`, private), so a Vue or Angular app of the same examples reuses it:

```
examples/shared/
  src/meta/<slug>.ts   each example's metadata: title, description, category, order, features,
                       docs link, layout, height (one file per example, for every framework)
  src/meta-types.ts    its shape, the categories and the default heights
  src/themes/          the five themes (one CSS file each, values only) and their list
  src/embed/messages.ts  the embed's messages to the site (`fragiola:example:*`)
  scripts/             the examples finder, the manifest builder, the loader generator
  e2e/                 every Playwright spec (smoke with axe, themes, iframe,
                       examples/<slug>.spec.ts), run against each framework's embed
                       (`examplesE2eConfig`)
  tests/               the metadata, themes, contrast and e2e-helper checks
```

An example of this app is a folder `src/examples/<slug>/` with an `index.tsx`, and its metadata is
found by its slug. A folder without metadata, or metadata that no framework app has a folder for,
fails `examples/shared/tests/meta.test.ts`.

## Categories

The gallery groups examples by what they show (`CATEGORIES` in `examples/shared/src/meta-types.ts`,
in sidebar order; the site export contract calls a category a `level`).

| category | what belongs in it |
|---|---|
| `basics` | how a pivot table is assembled and what it shows: values, subtotals and collapse, the row layouts, a heatmap, orders |
| `interaction` | what a person does with it: the full field list UI, drill-down, the keyboard, right to left, a large data set |
| `data` | the data and the configuration as the app's: derived fields, a custom aggregator, export, persistence, undo and redo |

## Adding an example

1. Create `src/examples/<slug>/index.tsx` and `styles.ts`, and its metadata in
   `examples/shared/src/meta/<slug>.ts` (see `meta-types.ts`).
2. `pnpm dev` at the root lists it in the playground (`apps/playground`), with hot reload and the
   five themes: `http://localhost:5173/?example=<slug>`. The embed alone is
   `pnpm --filter examples-react dev` (`http://localhost:5199/?id=<slug>`, it regenerates the
   loaders).
3. The smoke e2e visits it in every theme (with axe) and inside an iframe. Add a spec for its main
   behaviour in `examples/shared/e2e/examples/<slug>.spec.ts`: it reaches the example only through
   `data-pivot-table-part`, the position and state attributes (`data-row-index`, `data-axis`,
   `data-collapsed`, …), roles, accessible names, text and test ids, so every framework's embed
   runs it unchanged.
4. Write it in `examples/vue` too (`index.vue` and its single-file components) and in
   `examples/angular` (`index.ts` and its standalone components, each row and cell an OnPush
   component of its own), the same `styles.ts`: a framework of `COMPLETE_FRAMEWORKS`
   (`examples/shared/e2e/available.ts`: React, Vue and Angular) that lacks it fails its spec.

## Anatomy of an example

A reader opens `index.tsx` and sees the logic first: what is rendered, how the pivot table is
assembled, which API is called. How it looks is one click away, in `styles.ts`. The code panel
shows the example's files, the shared demo content it imports and nothing else.

- **The example assembles the pivot table itself** (`<PivotTable.Root>`, the table, its rows and
  cells in `index.tsx`, its controls with the part hooks): `_kit/` never renders a primitive or
  calls a part hook (`tests/examples.test.ts`). Each example is whole on its own: a reader copies
  one folder (and the `_kit/` files it imports), never another example's.
- **Copyable imports only**: `react`, `@fragiola/pivot-table-react` and its subpaths
  (`/drag-and-drop`, `/virtualization`, `/derive`, `/export`, `/aggregators/stats`),
  `lucide-react`, Fragiola UI through `#/components/ui/*` and `#/components/atoms/*`, `#/lib/cn`,
  `#/hooks/*`, and relative files.
- **Classes live in `styles.ts`**: no class string and no `cn()` in a `.tsx`. A part whose look
  follows its state reads its `data-*` (`data-total:`, `data-subtotal:`, `data-dragging:`,
  `data-drop-target:`), or takes a function of its state (`className={styles.header}`,
  `style={styles.headerStyle}` for the compact tree's indentation).
- **Theme-agnostic**: colours are Fragiola UI's palette roles (`bg-palette-base`,
  `text-palette-accent/85`) and the theme's per-palette colours (`--pt-line`, `--pt-header-bg`,
  `--pt-total-bg`, `--pt-heat`), and sizes and shapes are the theme's `--pt-*` tokens (the cells'
  `--pt-cell-px` / `--pt-cell-py`, the grid lines' `--pt-grid-style`, the tree's `--pt-indent`).
  Never a fixed colour.
- **The children functions are stable**: declared outside the component, so a change calls them
  again only for the rows and cells it changed (`PivotTable.Rows`, `Row`, `Cell` and
  `HeaderCell`).
- **Text and formats are the app's**: field, key and aggregator words come from `_kit/fields.ts`,
  numbers and dates from `_kit/format.ts` (`Intl`), announcements from `_kit/announce.ts`.
- **Names are the app's**: the table's `aria-label`, every toggle's, every control's.
