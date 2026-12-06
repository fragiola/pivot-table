# Fragiola Pivot Table

A **headless**, accessible pivot table: a versioned configuration document over a flat record set,
grouped into row and column trees with subtotals at every level and grand totals, built-in and
app-defined aggregators, several values side by side, value filters, key and value ordering,
expand/collapse, drill-down, heatmap scale data and a keyboard model, with drag and drop of fields
and virtualization as opt-in features. It ships behaviour, accessibility and the state every
control needs. It ships **no CSS, no icons, no menus, selects or buttons, no number or date
formatting, and no text**. Styling and controls belong 100% to the consuming developer; the
package never assumes Tailwind, shadcn or anything else.

Its architecture is Fragiola's (`../guidelines`), with **Dockable (`../dockable`) as the reference
implementation** (the command catalogue, `site/`), Query Builder (`../query-builder`) as the
closest domain and the source of the toolchain, the scripts and the CI (a document over a
configured set of fields, controls as part hooks, pure subpath functions, `FEATURE_KEYS`, the
keyboard move and its announcements, the www-before-npm path), Data Grid (`../data-grid`) for
cells, spans, virtualization and the feature hook points, Tree (`../tree`) for the treegrid, and
Grid Layout (`../grid-layout`) for this file. A framework-free core holds everything that is not
rendering; each framework has a thin adapter.

| package | name | contains | depends on |
|---|---|---|---|
| `packages/core` | `@fragiola/pivot-table` | the pivot configuration document (v1) and its JSON Schema, the records source and the fields configuration, the aggregators, the staged computation, the model and its command bus (commands with JSON Schemas, `get`/`is` keys), the engine (cell keyboard, focus, part attributes, announcements as data), the feature registry with `dragAndDrop()` and `virtualization()`, and the `/derive`, `/export` and `/aggregators/stats` subpaths | DOM only, zero runtime deps |
| `packages/react`, `packages/vue`, `packages/angular` | `@fragiola/pivot-table-react`, `-vue`, `-angular` | the primitives and part hooks over the core, the core re-exported (Epics 2-4) | the core (`workspace:*`, published as the exact version); the framework as a peer |
| `apps/playground` | `playground`, private | the dev app: every example in place, dev-only scenarios, the bare and stress fixtures for Playwright | the React adapter |
| `examples/shared`, `examples/react`, `examples/vue`, `examples/angular` | `examples-shared`, `examples-react`, `examples-vue`, `examples-angular`, private | the examples' metadata, themes, embed protocol, manifest, loaders and Playwright specs; the React, Vue and Angular embed apps and their examples | the React adapter; the Vue adapter; the Angular adapter |
| `site` | `site`, private | the site export (fragiola.com/pivot-table, contract v1.9) with the docs, and the repository's script tests | the examples apps (built into the export) |

Today `packages/core` (the document, the records and fields, the aggregators with
`/aggregators/stats`, the staged computation, the model with its commands and reads, the part
attributes and the table grid, the engine, the feature registry with `/drag-and-drop` and
`/virtualization`, the pure `/derive` and `/export` subpaths), `packages/react` (the `PivotTable`
primitives and part hooks, [The React adapter](#the-react-adapter)), `packages/vue` (the same
primitives and composables in Vue, [The Vue adapter](#the-vue-adapter)), `packages/angular` (the
same parts as directives and injection functions in zoneless Angular,
[The Angular adapter](#the-angular-adapter)), `apps/playground`,
`examples/shared`, `examples/react`, `examples/vue` and `examples/angular`
([The examples](#the-examples)) and `site` (the site export, the docs in React, Vue and Angular and
the script tests, [The site export](#the-site-export)) exist.

**v1 is complete** (Epics #5, #9, #12 and #15): the core, the React, Vue and Angular adapters,
every example in each framework against the same e2e suite, and the docs. It reaches people on
fragiola.com first, through its registration in www (fragiola/www#110), and is released on npm by
the release workflow ([Releasing](#releasing)).

## Non-negotiable rules

1. **References are references only.** `references/<ref>` is studied to understand features,
   behaviour, edge cases and how things work. **Nothing is copied from it**: no code, no files, no
   types, no tests, no CSS, no docs text, no API copied as is, not even "adapted" or translated
   snippets. The model, API, primitives and implementation are Fragiola's own, designed from the
   guidelines. Upstream tests and issues describe behaviour to reproduce with our own tests
   ([Provenance](#provenance)). `packages/core/tests/guard.test.ts` fails on a header that claims
   a port, and on an import of the reference's packages.
2. **Light and fast, as a habit, not a limit.** Write the simple version: no duplicated logic, no
   heavy abstractions, zero runtime dependencies in the core (adapters depend only on their
   framework as a peer), ESM only, `"sideEffects": false`, tree-shakeable, opt-in code on subpaths.
   Hot paths stay proportional to the change, with fine-grained subscriptions and no layout reads
   in loops. **There are no numeric size or timing budgets**: no `size-budgets.json`, no size or
   time gate, no "max KB" rule; `pnpm size` and `pnpm bench` are reports. A change is never
   stopped, refused or questioned because of its size
   (`../guidelines/architecture/size-and-performance.md`).
3. **Core + adapters.** All logic that is not rendering lives in `packages/core`, which never
   imports a framework and never touches global `document`, `window`, `requestAnimationFrame`,
   `ResizeObserver`, `crypto` or the timers: DOM access goes through the root element's
   `ownerDocument`/`defaultView`, ids come from an injectable `createId`. The model loads in plain
   Node. `packages/core/tests/guard.test.ts` enforces it.
4. **One model API.** State is plain, frozen, JSON-shaped data; every change is a command
   (`<entity>.<verb>`) through the bus, which never throws on bad input and returns a typed
   result; every question is a key on `run`, `can`, `check`, `get`, `is`
   (`../guidelines/architecture/model-api.md`).
5. **Headless.** No CSS, class names, text, formatting or accessible names of the library's own;
   no element for state an app can show itself (filter menus, aggregator pickers, toggles):
   controls are part hooks on the app's elements. State is `data-*` (present or absent) and ARIA
   only (D7).
6. **App policy stays in the app**: no undo/redo, persistence, translations, labels, number or date
   formats, or announcement text in the packages; the examples show them as copyable code.
7. **Every rule a reviewer would otherwise remember is a test**: the guard test, schema/type
   equality, the layout check, the CI workflow guard, the bundle guard, the work-count tests.

## Decisions (D1–D14)

The decisions of Epic #5 (D14: Epic #24). A change that breaks one is a decision for the
maintainer.

- **D1 Document.** The document is the **pivot configuration**, not the data: `{ version: 1,
  rows: FieldName[], cols: FieldName[], values: Value[], valuesAxis: "cols" | "rows", filters:
  { [field]: { exclude: Scalar[] } | { include: Scalar[] } }, order: { rows: Order, cols: Order },
  collapsed: { rows: KeyPath[], cols: KeyPath[] }, totals: { rows: boolean, cols: boolean,
  subtotals: boolean }, rowLayout: "compact" | "tabular" }`. `Value = { id, aggregator, fields:
  FieldName[], options? }`; `Order = { by: "key", direction } | { by: "value", valueId, direction
  }`; `Scalar = string | number | boolean | null`; a `KeyPath` is an array of scalars from the
  axis root. `null` is the **missing** bucket (a missing attribute, `null`, `undefined`), distinct
  from the string `"null"` (the reference merges them). Defaults fill every optional field; ids
  generated at load when missing (injectable `createId`). JSON Schema,
  `validatePivotTable(json, options)`, `PivotTableValidationError` with `issues` and JSON paths,
  `get("pivot-table-json")` round trip.
- **D2 Records and fields are a source, not the document.**
  `createPivotTableModel<Types>(json, { records, fields?, aggregators?, features?, createId? })`.
  `records`: an array of objects or an array of arrays whose first row is the header (a short row
  is padded with missing, a long row truncated). `records.set { records }` replaces them (one
  event; envelope validated, each record shape-checked). `fields`: `{ name, datatype?: "string" |
  "number" | "boolean" | "date", order?: Scalar[] (an explicit order, unknown values after it in
  natural order) | comparator, derive?: (record) => Scalar, hidden?, areas?: ("rows" | "cols" |
  "values")[] }`; datatype inferred from the first non-missing values when omitted; labels are
  data the app renders. Functions never enter the document. Typed by a `Types` registry
  (`Types["record"]`).
- **D3 Commands** (`<entity>.<verb>`, Dockable's `defineCommand` catalogue with JSON Schemas,
  `model.get("commands")`, generated `site/docs/api/commands.mdx` checked by `pnpm check`):
  `field.move { field, to: { area: "rows" | "cols" | "unused", index } }`, `value.add {
  aggregator, fields, index? }` (returns the new `valueId`), `value.remove { valueId }`,
  `value.set-aggregator { valueId, aggregator }`, `value.set-fields { valueId, fields }`,
  `value.move { valueId, index }`, `values.set-axis { axis }`, `filter.set { field, exclude |
  include }`, `filter.toggle-value { field, value }`, `filter.only { field, value }`,
  `filter.clear { field? }`, `order.set { axis, order }`, `group.toggle { axis, key }`,
  `group.set-collapsed { axis, key, collapsed }`, `groups.collapse-all { axis, level? }`,
  `groups.expand-all { axis }`, `totals.set { ... }`, `layout.set { rowLayout }`, `records.set`,
  `batch`. Refusals (`refused`): a field `hidden` or not allowed in an area, an unknown
  aggregator, a wrong number of input fields, collapsing a leaf. Never throws.
- **D4 Staged, memoised computation (the hot paths).** (1) **Index** once per `records.set`: per
  field a dictionary of distinct values → integer codes and a column of codes (derived fields
  computed here, once). (2) **Group** when rows, cols or filters change: one pass over the
  included records builds a row trie and a column trie of codes (inner nodes are the subtotals)
  and assigns each record to its leaf pair. (3) **Aggregate** when values change: one accumulator
  per (row node, col node, value) including subtotal and total nodes, filled from the grouping
  without regrouping. (4) **Order** children per trie node when the order or the grouping changes
  (natural sort: numbers before strings, digit runs compared as numbers; explicit orders;
  comparators; value order reads cached totals). (5) **Flatten** the visible headers when collapse
  state changes (no aggregation). Each stage is skipped when its inputs are unchanged; `Set`s for
  uniques; quantiles sort once per cell, lazily on read. Results keep identity when equal, so
  adapters re-render only what changed.
- **D5 Aggregators are pure specs.** `defineAggregator({ id, inputs: 0 | 1 | 2, kind: "count" |
  "number" | "ratio" | "text" | "scalar", init, push, value })` with `value(acc, ctx)` given the
  row, column and grand totals' accumulators (fractions of total/row/column); numbers read with
  the field's datatype, a non-number skipped. Built-ins in the root: `count`, `countUnique`,
  `listUnique`, `sum`, `average`, `min`, `max`, `first`, `last`, `sumOverSum`, `fractionOfTotal`,
  `fractionOfRow`, `fractionOfColumn` (over sum or count, an option). On `/aggregators/stats`:
  `median`, `quantile`, `variance`, `stdev` (sample or population option). The model's
  `aggregators` option defaults to the root's; a document naming an unknown aggregator is an
  issue. Division by zero yields `null`, never `NaN`/`Infinity`.
- **D6 Accessibility (no APG pattern for a pivot table; recorded in `guidelines/decisions.md`).**
  **Compact row layout (default)**: the table is an APG **treegrid**: one header column; every row
  group is a `row` with `aria-level`, `aria-expanded` (collapsible) and its subtotal cells; leaf
  rows have no `aria-expanded`; Right expands / moves into the first child, Left collapses / moves
  to the parent on the row header. **Tabular row layout**: an APG **grid**, one `rowheader` column
  per row field with row spans, a collapse toggle per group header (an app button wired by a part
  hook with `aria-expanded`). Columns are always nested `columnheader`s with column spans and the
  same toggle hook. One tab stop, roving focus over every header and data cell: arrows, Home/End
  (row), Ctrl+Home/End, PageUp/PageDown (a page of visible rows), Enter/Space on a group header
  toggles it; a spanned cell is one stop and moving out keeps the row or column the focus came
  from (data-grid's spans). `aria-rowcount`/`aria-colcount`/`aria-rowindex`/`aria-colindex` when
  virtualized. Accessible names and every text are the app's.
- **D7 Part and position attributes (recorded in `guidelines/decisions.md`).**
  `data-pivot-table-part` on every element (`root`, `areas`, `area`, `field`, `value`, `table`,
  `head`, `body`, `row`, `corner`, `header-cell`, `cell`, `toggle`, `drop-indicator`);
  `data-pivot-table-path` on rows and header cells (the index path in the visible trie, `/0/2`, as
  Tree's), `data-axis`, `data-level`, `data-area`, `data-field`, `data-value-id`; boolean state
  present or absent (`data-subtotal`, `data-total`, `data-collapsed`, `data-expanded`,
  `data-filtered`, `data-focused`, `data-dragging`, `data-missing`). Records come from core keys
  (`get("cell-attributes-by")`, `get("header-attributes-by")`, `get("row-attributes-by")`), so
  every adapter is identical.
- **D8 Reads.** `get("row-headers")` / `get("col-headers")` (visible header nodes: key path,
  level, span, subtotal/total, collapsed), `get("visible-rows")`, `get("visible-cols")`,
  `get("cell-by", { rowKey, colKey, valueId })` → `{ value, kind, count }`,
  `get("cell-records-by", ...)` and `get("cell-filter-by", ...)` (drill-down: the records, and the
  `{ field: value }` criteria that select them), `get("value-scale-by", { valueId, scope: "all" |
  "row" | "col", key? })` → `{ min, max }` (heatmaps, data only), `get("field-values-by", { field,
  search? })` → distinct values with counts and `included`, `get("fields")`, `get("table")` (the
  computed table as JSON, for `/export` and charts). `is("group-collapsed", ...)`,
  `is("value-filtered", ...)`.
- **D9 No text, no formatting in a package.** Values are numbers/scalars with their aggregator's
  `kind`; the examples format with `Intl.NumberFormat` / `Intl.DateTimeFormat` in a copyable
  `_kit/format.ts`; the missing bucket's label is the app's. `/derive` date parts compute in UTC or
  a given IANA zone through `Intl` (`decisions.md#date-time`).
- **D10 Feature registry from the first feature** (`guidelines/architecture/features.md`,
  `FEATURE_KEYS` as `../tree` and `../query-builder`): `dragAndDrop()` (`/drag-and-drop`): fields
  between the areas and within one, a field dropped on the values area runs `value.add` (default
  aggregator: `sum` for a number field, else `count`), Pointer Events with pointer capture, rects
  measured once at drag start, pointer work on the root's `defaultView` frames, drop targets asked
  with `model.can`; keyboard move: Space grabs, arrows go through every place the field may take
  across the areas in order (refused places skipped; in RTL ArrowLeft goes on and ArrowRight back,
  the direction read once at the grab), Enter or Space drops, Escape cancels, Tab cancels and
  leaves; announcements as data (`{ kind, field, to? }`). `virtualization()`
  (`/virtualization`): row and column windows with overscan, sizes estimated then measured once
  and cached, a tabular row span cut by the window's start repeated in its first row with
  `data-continued`, sticky headers by structural style only. A bare fixture (no feature) and a
  stress fixture (every feature) in the tests.
- **D11 Pure subpaths, not features.** `/derive`: `bin(field, width)`, `datePart(field, part, {
  timeZone? })` returning `derive` functions for the fields config. `/export`: `toTsv(table,
  options?)`, `toCsv(table, options?)`, `toJson(table)` over `get("table")` (raw values; an
  optional `format(value, cell)` callback), no model needed. Each adapter re-exports them on the
  same subpaths.
- **D12 www before npm.** The library registers on fragiola.com before any npm release (user
  decision; precedent `@fragiola/query-builder` D12 and fragiola/www Epic #98). Site contract
  `../www/CONTRACT.md` **v1.9** (`CONTRACT_VERSION` `"1.9"`; planned as v1.8, www moved to v1.9
  before the export landed, Issue #8), dev port **5199**. The npm release followed, once the user
  validated the library on fragiola.com ([Releasing](#releasing)).
- **D13 Repository visibility.** `fragiola/pivot-table` is public (it already existed so; www
  clones it to build fragiola.com).
- **D14 The drag's presentation is the core's structural style** (Epic #24, Assumptions 1 and 2;
  `guidelines/components/primitives.md`: position, inset/size, transforms for previews). The
  `DropIndicator` gets its geometry from the rects measured at the drag's start (`style-by` `{
  part: "drop-indicator", area }`): `position: absolute` in its area, a line in the gap before the
  target item, after the last item or at the start of an empty area, logical offsets (RTL aware),
  worked out again only when the place changes; the app's `style` merges over it. `DragPreview` is
  a part (`drag-preview`) rendered only during a pointer drag, with the field as state,
  `aria-hidden`: `position: fixed`, `top`/`left` 0, a `transform` keeping the press's offset in the
  field under the pointer, `pointer-events: none`, moved once an animation frame through the view
  key `"drag-preview"` (`engine.adapter.subscribe(listener, key)`), which only the preview
  subscribes to: a pointer move renders nothing else (work-count tests in each adapter). Replaces
  Issue #6's "`DropIndicator` places nothing".

### Decisions taken during implementation

Recorded as the Issues land: what was decided, why, and what was left aside.

- **Scripts come with their inputs** (Issue #1). `check:commands` (the generated command reference
  drift check) comes with the command catalogue (#2); `dev`, `site:export` and `site:dev` with the
  playground and the embed app (the React Epic). The CI jobs that need them exist from the first
  commit and skip until then: E2E by `Changes` (no playground, no examples app), Site export by
  `hashFiles('site/export.ts')`.
- **The guards list the planned subpaths** (Issue #1). `scripts/check-bundle.ts` and
  `scripts/size-report.ts` name `/drag-and-drop`, `/virtualization`, `/derive`, `/export` and
  `/aggregators/stats` (built as `aggregators-stats.js`) from the start; an entry not built yet is
  skipped by the guard and reported as "not built" by the size report. Each Issue that builds one
  adds it to `tsdown.config.ts` and `exports`.
- **`pnpm bench` passes with no bench** (Issue #1, `--passWithNoTests`): the benches come with the
  hot paths (#2); they are a report, the work-count tests in `pnpm test` guard the behaviour.
- **Values are read with a datatype only when the app gives one** (Issue #2). A given `datatype`
  coerces at indexing (`"12"` → 12 for `number`, numbers to text for `string`, `"true"` for
  `boolean`, a parsable string or a `Date` to its time for `date`); an inferred one (the first 16
  non-missing values: one type for all, else `string`) keeps the values as they are, so a mixed
  field keeps its numbers. A `Date` is always its time in ms (a `date` datatype), a non-finite
  number is missing. A field the document names but no record holds groups as all-missing (the
  document stays valid across `records.set`); a command naming an unknown field is `not_found`.
- **Records are kept as given** (Issue #2): an array of objects is neither copied nor frozen (the
  app treats it as immutable); header rows become frozen objects once. The model's `PivotTableState`
  is `{ document, records }`, the events' `before`/`after`.
- **Natural order** (Issue #2): numbers, then strings (digit runs as numbers, case folded, the
  shorter of equal numbers first), then booleans, the missing bucket last. A descending key order
  keeps the missing bucket last; an explicit order puts its values first in its order, the rest
  after in natural order; a comparator decides alone. An order by value sorts each group's children
  by their total (row total for rows, column total for columns), ties by key ascending, a group
  with no value last.
- **Totals and lines** (Issue #2). `totals.rows` is the grand total row, `totals.cols` the grand
  total column, `totals.subtotals` every group's; an axis with no field always shows its total
  line. Every level is always aggregated: the flags and collapse only flatten. An axis is
  `VisibleLine`s (`key`, `depth`, `kind`: `group` / `leaf` / `subtotal` / `total`, `collapsed`,
  `cells`, `path`, `valueId`) and `HeaderCell`s (`start`/`span` along the axis, `level`/`levels`
  across it). Nested headers (columns, tabular rows) list a group's children then its subtotal; a
  collapsed group is one `group` line. Compact rows list each group before its children, its cells
  its subtotal (`cells: false` when subtotals are off). Values along an axis make one line per value
  and, with two or more, a header level of their own. `get("table")` is all of it with the cell
  matrix (`null` where a line shows no cells).
- **A cell with no record** is `{ value: null, kind, count: 0 }`; an aggregator's `NaN` or
  infinity becomes `null` (Issue #2).
- **Aggregator semantics** (Issue #2): the missing value is left out of `countUnique` and
  `listUnique`; `listUnique` is the distinct values in natural order (an array, kind `text`: the
  app joins and formats them, D9); `first`/`last` are in record order (so a subtotal's first is
  its records' first); `sum`, `average`, `min`, `max` are `null` with no number; the fractions read
  one field (`inputs: 1`) and take `{ over: "count" }` to divide the count of the field's
  non-missing values instead of its sum; `median` and `quantile` (`{ q }`, linear interpolation)
  keep the cell's numbers and sort them when read; `variance` and `stdev` are one pass (Welford),
  a sample's by default, `{ population: true }` for a population's.
- **Command rules beyond D3** (Issue #2): `value.add` takes the new value's own `id` (the naming
  rule's exemption) and refuses a taken one; `value.set-aggregator` keeps the first fields when the
  new aggregator reads fewer and is refused when it reads more, and replaces the options (drops
  them when none are given with a new aggregator); `value.remove` puts an order by that value back
  to the key order, same direction; `field.move` keeps an axis' collapsed group only while the
  fields above it stay; an empty exclusion is no filter and duplicates are dropped, an empty
  inclusion keeps nothing; collapsing a group the grouping lacks is `not_found`, expanding one is
  always allowed (collapsed key paths outlive a filter or a record set); `groups.collapse-all`
  without a level collapses every level. A command whose reducer or app callback (a derivation)
  throws is `refused` with the message, the state put back.
- **Reads** (Issue #2): `value-scale-by` spans the leaf cells (a total line counts on an axis with
  no field), never subtotals; `cell-filter-by` gives the axes' criteria (the document's filters
  apply besides); `field-values-by` counts before any filter; `aggregators` lists ids, inputs and
  kinds for a picker.
- **Descriptions live in the catalogue** (Issue #2): `get("commands")` carries each command's
  description beside its schemas, as the guidelines' model page says; no `/command-descriptions`
  subpath (Query Builder's), the descriptions are short.
- **Work counts** (Issue #2): `src/compute/work.ts` counts each stage's runs and every
  accumulator push; no entry exports it, the work-count tests read it.
- **The feature seam** (Issue #2, for #3): `src/features/keys.ts` (`FEATURE_KEYS`, model and engine
  lists per feature, empty until #3), `feature-types.ts` (`Feature<Commands, Get, Is>`, types only,
  merged into the model's verbs by the `features` option's tuple), `registry.ts` (`checkFeatures`:
  a feature twice or a missing requirement throws naming it; `featuresOf(model)`, a module
  `WeakMap`). A command a feature owns and the model lacks is `not_found` naming the feature.
- **The grid** (Issue #3, D6). The table is a grid of rows and columns, 0-based from its top
  start: the head's rows (one per column header level), then one per row line; the row headers'
  columns (one per row header level), then one per column line (`get("grid")`). Header cells,
  cells and rows carry their position as `data-row-index` / `data-col-index` (model attributes,
  so a server render has them); the engine finds a stop's element by them. ARIA indexes and
  counts come only with `virtualization()` (D6). An adapter renders a row from
  `get("row-cells-by", { rowIndex, range? })` (the corner, the header cells starting there, the
  cells), never from the whole matrix.
- **Spans are native table attributes** (Issue #3): `colspan` / `rowspan` past one on header cells
  and the corner (the adapters render `table`, `thead`, `tbody`, `tr`, `th`, `td` with the D6
  roles); a CSS-grid rendering reads the spans from `row-cells-by`. The corner is no stop.
- **Attribute keys** (Issue #3, D7). The model computes every part's record from the state:
  `root-attributes` (with `data-row-layout`), `part-attributes-by { part }` for the parts that stand
  for no entity (`areas`, `table`, `head`, `body`, `corner`, `drop-indicator`), `row-attributes-by
  { rowIndex }`, `header-attributes-by { axis, index, from? }`, `cell-attributes-by { row, col }`
  (line indexes), `toggle-attributes-by { axis, key }` (`aria-expanded`, `tabindex: -1`),
  `area-attributes-by`, `field-attributes-by`, `value-attributes-by`. A record keeps its identity
  while the grid (or the fields) it is read from does. The engine's keys of the same names add the
  view's state (`tabindex`, `data-focused`, the features'): a new object per read. A cell is
  `data-subtotal` when either line is a group's own or a subtotal, `data-total` when either is the
  grand total; `data-missing` marks a header of the missing bucket.
- **The keyboard** (Issue #3, D6). Only a key whose target is the stop itself is the table's (an app
  control inside a header keeps its keys). Arrows move out of a stop's span keeping the anchor's
  other side; Home/End the row's first/last stop, Ctrl (or Meta)+Home/End the grid's; PageUp/Down
  move by the rows `virtualization()` has in view, else by the engine's `pageSize` option (10).
  Enter and Space toggle a group header on either axis, in both layouts. In the compact tree column
  Right expands a collapsed group, moves into an expanded group's first child (D6, as a tree) and
  into a leaf's cells; Left collapses an expanded group, else goes to the parent group, else moves
  left. Tabular Left/Right only move. The default tab stop is the first stop (the first column
  header); `engine.run("focus", { rowIndex, colIndex })` moves it.
- **Focus across commits** (Issue #3). The anchor is kept by what it points at (a header level, or a
  line by kind, key and value); a line gone falls back to its closest ancestor group's line (the
  same value first; never the grand total), else to the same index, clamped. The focus is given back
  only when it was on a stop when the command started (a middleware notes it), after the adapter's
  render (`adapter.flush()`); a pointer press cancels a focus still waiting.
- **Announcements** (Issue #3): every commit while attached is `{ kind: <command>, field?, axis?,
  key?, valueId?, collapsed? }` (the payload's fields; `collapsed` after a group command), a drag's
  steps `{ kind: "grab" | "drag-over" | "drop" | "cancel", field, to? }`.
- **The registry** (Issue #3, D10). Features are installed on the model (`features`, D2) and set up
  by each engine (`feature.engine(kit)`); `defineFeature<Types>(spec)` makes one. The engine's
  verbs are typed from its model's features (`FeaturesOf<M>`); a kind of key a feature adds none of
  is `NoKeys` (`object` would absorb the others' in a union). Hook points, each walked in install
  order: `keydown` (before the table's keys, on a stop, a field, a value or the root), `attributes`,
  `styleOf`, `reveal` (the focus moving to a stop), `tabStop` (where the tab stop is while the
  active stop is not rendered), `pageSize`, `rendered` (after `adapter.flush()`), `attach`; and
  `run` / `get` / `is` keys. An action of a feature that is not installed is `not_found` naming it
  (`"grab" requires the dragAndDrop() feature`).
- **Structural style is data** (Issue #3): `engine.get("style-by", request)` returns a
  `StructuralStyle` record built only in `src/engine/structural-style.ts` (sticky head, corner and
  row headers, spacers, `touch-action: none` on a draggable field); nothing in the core writes
  `.style`, and the guard pins the record's properties.
- **`dragAndDrop()`** (Issue #3, D10): fields only (a value is reordered or removed by the app's
  controls through `value.move` / `value.remove`); the unused area is one place, the values area
  one place per gap (`value.add` with its `index`, `sum` over the field when it is a number and
  `sum` is an aggregator, else `count` with no field). With the feature, a field is a tab stop of
  its own (`tabindex: 0`), the dragged field and the root are `data-dragging`, the target area
  `data-drop-target`, the drop indicator `data-index`. A pointer place is in reading order among the
  area's items, the direction read once at the drag's start; a drag's Escape is heard anywhere in
  the root. A keyboard drop gives the focus back to the field.
- **`virtualization()`** (Issue #3, D10): the scroll element is the root by default; the head's
  height and the header columns' widths are measured once per head shape (sticky offsets, and left
  out of the view's size); a size of 0 (no layout) is no measurement. The window keeps its identity
  while it is the same. No row is pinned: while the active stop is out of the window the tab stop
  is the window's first line (same column), and moving the focus scrolls the window to it.
- **`/derive`** (Issue #4, D11): `bin(field, width)` gives a bin's lower bound (a number, so the
  natural order sorts bins numerically; a negative value falls in the bin below, `-0` is `0`, a
  ratio a hair under a whole number counts as it), reads numbers and numeric strings, anything else
  `null`. `datePart(field, part, { timeZone? })` reads a `Date`, epoch ms or a string `Date.parse`
  reads; parts are numbers (`year`, `quarter`, `month` 1-12, `day`, `weekday` ISO 1-7, `hour`,
  `minute`) or sortable keys (`date` `YYYY-MM-DD`, `year-month` `YYYY-MM`), never names (D9); UTC
  by default, a zone's offset read from `Intl.DateTimeFormat#formatToParts` once per zone and
  quarter hour; the process' zone is never read. A zero, negative or non-finite width and an
  unknown time zone throw a `RangeError` when the config is written (a configuration error, like a
  feature listed twice), never while indexing. Each reads the record's raw value (a `derive`
  function sees the record as given, before any datatype).
- **`/export`** (Issue #4, D11): the table is laid out as the grid shows it (the head's rows over
  the row headers' columns, the corner empty); a spanned header is written in its first slot, the
  slots it spans empty (merged cells). Values are raw: a header's is its key's last part (`null` for
  a total, a value header's its value id), a cell's its value; the default text is `""` for `null`,
  a list joined with `", "`, else `String(value)`, and `format(value, item)` (`item`: the header
  cell or the cell with its lines and place) replaces it. `toCsv`: RFC 4180 quoting (separator,
  `"`, CR, LF), CRLF after every record, `separator` and `newline` options. `toTsv`: `\t`, `\n`,
  `\r`, `\\` escaped in a value, `\n` after every line. `guardFormulas` (both, off by default)
  prefixes `'` to a text starting with `=`, `+`, `-`, `@`, a tab or a CR, never to a number's text.
  `toJson` is `JSON.stringify(get("table"))`. `textOf` (the default text) is exported for a
  `format` that labels only some items.
- **The engine tests render with a minimal adapter** (`tests/engine/render.ts`: the parts from the
  attribute keys and `row-cells-by`, the window with `virtualization()`), so the jsdom suites run
  the keyboard, drags and windows as an adapter would.
- **What the adapters needed of the core** (Issue #6, Epic #9: the adapter renders and wires, a
  decision is a core key). `document.set { document }` replaces the whole configuration, loaded and
  checked as `createPivotTableModel` loads one (issues at `/document/...`), each top-level part equal
  to the current one (JSON) keeping the current one, so the same document again is no change and a
  new filter regroups only: what a controlled root runs. `cell-value-by { row, col }` is the cell a
  row line and a column line show (`null` where a line shows none, the `table` read's rule, one
  helper), the same object while the aggregation is. `area-items-by { area }` is what an area lists
  (an axis' fields, the unused fields, the values' ids), the same array while it is. A virtual
  window's spacers are a part (`spacer`, `part-attributes-by { part, axis, side }`: `aria-hidden`,
  `data-axis`, `data-side`), and the drop indicator's record carries `aria-hidden` (the live region
  announces the drag).
- **v1 follow-ups** (Issue #21, Epic #24).
  - **A batch's inner failure sits under `/commands/<i>`**: the model prefixes the error `path` (and
    its `issues`' paths) of an inner command's reducer with the inner path, as it already did for an
    invalid payload, an unknown command and a middleware error; a refusal with no path of its own is
    `/commands/<i>`. A nested batch nests the prefix (`/commands/0/commands/1/key`).
  - **`value-scale-by` spans every leaf of the grouping, collapsed or not** (Epic Assumption 4): it
    walks the tries' leaves, not the visible lines, so a collapse never moves a heatmap's colours;
    nothing documented "visible leaves" as a choice. `scope: "row" | "col"` reads the other axis'
    every leaf too, and a `key` that is a group, not a leaf, has no scale (`null`, `null`). The cache
    is per grouping and values, so a collapse keeps it.
  - **`bin()` rounds a bound to the decimals of `width`** (Epic Assumption 5): the decimals are read
    once from the width as written (`0.25` → 2, `1e-7` → 7), the bound is `Number(toFixed(d))`.
  - **`PartAttributes` types its keys by kind**: `NumberAttributes`, `FlagAttributes` (`""` or
    absent), `TextAttributes`, merged with a string-or-number index signature for the rest;
    `MutableAttributes` (a feature's writable copy) moved beside it in `attributes/`. Type fixtures in
    `tests/types/attributes.ts`.
  - **`FeatureEngine<Run, EngineGet>`**: `defineFeature`'s `engine` returns one typed by the
    feature's `run` and `engineGet`, so a handler takes its payload (and a read returns its result)
    with no annotation, and a declared action without a handler does not compile; the defaults keep
    the engine's loose view. Fixtures in `tests/types/features.ts`.
  - **A new `pageSize` is set on the same engine**: `engine.adapter.setOptions(options)` (Data
    Grid's precedent) replaces the options, read at each PageUp/PageDown. Each root makes its engine
    per model only and applies `pageSize` in a layout effect (React), a `watch` (Vue, the first one
    read with `toRaw`, untracked) or an `effect` (Angular, read `untracked` in the instance); the
    work-count tests prove no part renders again.
  - **The read hook is `usePivotTableState(selector, { isEqual, model })`** (Epic Assumption 3,
    Dockable's `useModelState`), `injectPivotTableState` in Angular. The selector takes the model
    (the model exposes no state object): React's snapshot is keyed by the document's and records'
    identities (`useSyncExternalStore` over `model.subscribe`); Vue's is a `computed` over the root
    store's version (or its own `model.subscribe` with `model`), keeping the last value when
    `isEqual`; Angular's a `computed` with `equal: isEqual` over the instance's store version (or a
    `signal` bumped by `model.subscribe`, released on `DestroyRef`). Every example component that
    showed `model.get(...)` read in render (headers' labels, cells' value styles, heat scales, the
    totals, layout and values-axis controls, the undo history's and export's outputs) selects it
    with the hook; the controls no longer mirror the model in local state. A header selects its
    label (a string), a cell the value list, so a collapse renders neither. The drill-down dialog
    keeps reading in render: it is modal, nothing changes under it.
  - **The drag's presentation** (Issue #22, D14).
    - **The line's rules**: the gap before the target item is its middle when the item before it
      (the dragged field included: it keeps its room) is on the same line, else the target's
      inline-start edge; after the last item, the last's inline-end edge; an empty area, offset 0
      across the area's block size. A list whose items each sit on their own line (two or more, no
      two sharing a line) gets a horizontal line along the item (`inlineSize`); `data-orientation`
      (`vertical` / `horizontal`, the line's own) says which, so CSS gives it its thickness. The
      unused area has no order: its indicator covers it, with no orientation.
    - **The area is the app's containing block**: the core does not style the area (a `position:
      relative` from the core would override an app's sticky or absolute area); the docs say to
      position it. Offsets are from the area's border box (the rects); an area that scrolls inside
      itself during a drag is not followed (rects measured at the start, Epic risk).
    - **The app's `style` wins on the indicator** (the Issue's "merges over it"), unlike the other
      structural styles: React wraps the app's `style` over the line, Vue passes `[line, style]` as
      the attribute, and Angular writes the line except the properties the template's element has
      inline after its first `detectChanges` (a static `style` or a `[style.*]` binding).
    - **A keyboard drag measures too**, at the grab (rects and direction, once), so its indicator
      has the same line; the RTL arrows use that direction.
    - **The preview's point is taken once a frame** (`shown`), in the same frame as the place; the
      grab offset is the press within the field's rect measured at the start (0 when the field is
      outside every area). The `"drag-preview"` key is emitted only when the point moved.
    - **The view key is a second channel in each adapter's store** (`store.preview`): React's
      `DragPreviewElement` subscribes to both (`useSyncExternalStore`, the style kept with `share`),
      Vue's `DragPreview` reads both versions in a `computed`, Angular's root bumps
      `store.preview` and calls `renderSoon` (no zone.js), and the directive's effect writes the
      transform on the element, so no view refreshes on a move (its count test expects none).
    - **The Full UI examples switch to the core's line now**: their `drop-line.ts` wrote
      `left`/`top`/`height` over the core's `inset-inline-start`, so the three files go and the line's
      class sets its thickness by `data-orientation`, centred with a logical margin. The redesign
      (the preview chip, the zones) stays Issue #23's.
  - **The Full UI builder** (Issue #23, Epic Assumptions 7 and 8).
    - **One frame, a CSS grid**: the root is a container (`@container`); the builder is a grid whose
      1px gaps over a `--pt-line` background are the lines between its cells. `PivotTable.Areas` is
      `display: contents`, so each `PivotTable.Area` is a cell of the grid beside the table's cell.
      Narrow, everything stacks; from `@xl` the fields go on top and the rows sit beside the table
      under the values; from `@3xl` the fields are a sidebar. The zones come in reading order
      (fields, values, columns, rows), which is also their tab order. The table's outer top and
      inline-start lines are dropped: the frame's lines take their place.
    - **The area's element is the whole zone** (a `fieldset` named by its heading): title, axis
      order, items, the empty hint and the drop indicator are all inside it, so the drop target is
      the zone. The drag's look is the zone's `::before`, an inset frame under its content
      (`isolate`, `-z-10`): dashed in every zone while the root is `data-dragging`, solid and tinted
      in the `data-drop-target` one. The empty zone shows a hint and no indicator (the core's line
      for an empty area is its inline-start edge, which the zone's frame already shows); the unused
      zone has none either (its indicator covers it).
    - **A zone of one item keeps a vertical line** beside it: the core's rule (two or more items on
      their own lines make a list) is kept, since this Issue changes no package code.
    - **The source chip stays legible**: dashed accent border and tint, its icons faded, its label
      in the accent role (a faded label failed axe's contrast check mid-drag).
    - **Theme tokens**: `--pt-drop` moved from per palette (`--palette-accent`, near black in
      `light`) to a vivid accent per theme, with `--pt-drop-bg` (a target's tint) and `--pt-lift`
      (the preview's shadow), in the five themes.
    - **A field's kind** (`_kit/fields.ts` `fieldKind`): from the datatype of the fields
      configuration, the calendar's fields (`year`, `quarter`, `month`, `date`) as dates; `date`
      stays a `string` datatype (a `date` one would turn its values into times in other examples).
    - **A value's chip opens its menu** (Popover: aggregator and field selects, remove); its
      selects keep their names (`Aggregator`, `Field`, `Field 1`…). Reka UI keeps a just-closed
      select's layer for a moment, so the spec waits for the listbox to go before Escape.
    - **The RTL chevron**: mirrored (`-scale-x-100`), the expanded chevron's `rotate-90` pointed it
      up; in RTL it turns `-90deg` (every example's toggle, the three frameworks, and the
      state-attributes page's snippet).
    - **The RTL e2e of the drag** sets `dir="rtl"` on the embed's `<html>`: the Full UI example has
      no direction of its own, and the engine reads the root's computed direction at the grab.
  - **The site contract test adds a page of its own** (`tests/fixture`, listed in a config section
    only the test adds) instead of replacing `api/table`, so every real page and its anchors stay.
  - **Every MDX page is compiled** with `@mdx-js/mdx` (a `site` devDependency, www's exact 3.1.1;
    Epic Assumption 6), its frontmatter blanked line for line as www does, and its fenced code blocks
    checked closed in the parsed tree (CommonMark runs an unclosed fence to the end of the page, which
    compiles when no component encloses it).
- **Review 2026-12-06** (Epic #30).
  - **A column spacer holds its size with `minInlineSize`** (Issue #28): it is a `td` of an
    auto-layout table, where `inline-size` alone is a hint the table shrinks, so the scroll width
    fell short of the offsets `reveal` asked for. `spacerStyle("cols", …)` gives both; the row
    spacer (a `tr`) is unchanged.
  - **The column offset is the scroll from the inline start** (Issue #28): right to left a
    scroller's `scrollLeft` runs from 0 to a negative end, so `virtualization()` negates it where
    it reads and writes it (`directionOf` the scroll element, read at each scroll event and
    reveal, never cached: an app may switch `dir`).
  - **A field's filter is an own property** (Issue #29): `filterOf(filters, field)`
    (`src/document/filter-of.ts`) is how the reads and the filter commands ask, so a field named
    `constructor` or `toString` has no filter until one is set.
  - **`is("group-collapsed")` is a set lookup** (Issue #29): the collapsed keys of an axis as a
    set of `keyOf` strings, made once per `collapsed` slice (a weak map on the frozen array).

## The React adapter

`@fragiola/pivot-table-react` (Epic #9, Issue #6): the `PivotTable` namespace and the part hooks over
the core, which it re-exports whole (`export *`; `tests/index.test.ts` fails on a local name that
shadows a core one and on an undocumented export), with the core's subpaths mirrored: `/drag-and-drop`
adds `DropIndicator` and `DragPreview`, `/virtualization` adds `useVirtualWindow`, `/derive`,
`/export` and `/aggregators/stats` re-export.

- **Primitives** (`src/components/`): `Root` (a `div`; a `model`, or its own made once from
  `config` / `defaultConfig`, `records`, `fields`, `aggregators`, `features`, `createId`; the engine,
  `pageSize`, `onAnnounce`, `pivotTableRef`), `Areas`, `Area` (a children function per item: a
  field's name, a value's id in the values area), `Field`, `Value`, `Table` (`table`, `treegrid` or
  `grid`), `Head` (`thead`, sticky by structural style with a window), `Body` (`tbody`), `Cols` (a
  children function per head row: its grid row index), `Rows` (a children function per visible row
  line, `{ rowIndex, line }`, the window's with `virtualization()`), `Row` (`tr`, a children function
  per part of `row-cells-by`), `Corner` (`td`), `HeaderCell` (`th`) and `Cell` (`td`), whose children
  are nodes or a function of the state. The parts render the D6 roles and spread the D7 records of
  the engine's attribute keys (`tabindex`, `colspan`, `rowspan` as React names), structural style only
  from `style-by`. Every primitive keeps the contract (`tests/contract.test.tsx`).
- **Part hooks** (`src/hooks/`): `usePivotTable` (the model and the engine), `usePivotTableState` (a selection), `useField`, `useValue`,
  `useHeaderCell`, `useCell` (`{ state, props }`, the primitives' own), `useGroupToggle`
  (`{ state, props, toggle }` on the app's button: `aria-expanded`, `tabIndex` -1, the click runs
  `group.toggle`), `useFieldFilter` (the field's values with counts and `included`, `filtered`, a
  search kept by the hook; `toggle`, `only`, `clear`, `setSearch`), `useValueControls` (the value,
  its aggregator, every aggregator, the fields a value may read; `setAggregator`, `setFields`,
  `move`, `remove`), `useOrderControl(axis, { valueId? })` (`active`, `direction`; `toggle`, `set`);
  `createPivotTableRef` / `usePivotTableRef` (Tree's ref shape).
- **Per-cell subscriptions** (`src/utils/view-store.ts`, `src/hooks/internal.ts`): one store per
  root, told on every model commit and engine view change; each part reads its own slice (`useView`)
  and keeps its snapshot while it holds the same data (`share`: structural equality, equal parts
  keep their identity), so React renders only the parts whose value or attributes changed. Lists
  (`Rows`' rows, `Row`'s parts) keep each item's object by key (`shareBy`), so a scroll or a collapse
  calls the children functions only for what entered or moved. A `Flush` part renders with every
  change, after the parts, and calls `engine.adapter.flush()`. Gates: `tests/render-counts.test.tsx`
  (a collapse renders no cell outside the group again, one filter value only the cells whose value
  changed, a drag frame only the indicator, a focus move the two stops) and the scroll test of
  `tests/virtualization.test.tsx`.

### Decisions taken in Epic #9

- **A cell a collapse moves renders for its position, never its content** (Issue #6). D7 puts
  `data-row-index` / `data-col-index` on every cell, so a collapse that moves the rows below the group
  must update their elements; their state (`CellState` has the keys, not the indexes) keeps its
  identity, so a children function of the state (the app's formatting) is not called again. With
  nothing outside the group moving (no total below it), no cell renders at all. Both are gated.
- **The window is read by key in the root** (Issue #6). `Rows` and `Row` render the engine's
  `virtual-window` when it has one, with the spacers (a `tr`, a `td` per row before and after the
  column window, sized by `style-by`), without importing the feature's code: installing
  `virtualization()` is enough. `/virtualization` adds `useVirtualWindow` for an app that renders
  the lines its own way.
- **`DropIndicator` takes the core's line** (Issue #6, replaced by D14 in Issue #22). The indicator
  renders only while the drag points at its area (`area` prop, or the enclosing `Area`), with `{
  area, index, orientation }` and the core's geometry (`style-by` `drop-indicator`) under the app's
  `style`. Issue #6 had it place nothing (the place as data, the app positioning it); that left
  every app reading the layout to draw a line, so D14 moved the geometry into the core.
- **Controlled props are commands** (Issue #6). `config` is applied with `document.set` when it
  changes or when the model's document moved away from it (a change the app did not take is put back
  at the next render); `onConfigChange` hears every change of the document but the root's own;
  `records` (a new array) runs `records.set`. A root without `model` reads its model options once.
- **A field keeps the focus across a move** (Issue #6). A keyboard drop to another area remounts the
  field's element; `useField`'s ref gives the focus back to its new element in the same commit
  (Query Builder's `lost` handle).
- **Left and Right swap in a right-to-left table** (Issue #7, found by the `rtl` example). The
  engine reads the root's direction when a key is pressed (`src/engine/direction.ts`, Tree's
  `directionOf`): in RTL each arrow moves the way it points, and the compact tree column expands
  and goes in with Left, collapses and goes out with Right.
- **The examples' decisions** (Issue #7). The data sets are generated by `_kit/sales.ts` (a seeded
  mulberry32), never taken from the reference. `COMPLETE_FRAMEWORKS` was React only until Vue
  shipped its app (Epic #12 adds Vue; Query Builder lists all three). Categories `basics`, `interaction`,
  `data` ("Data and state"), default heights 460 / 520 / 560. A header's accessible name holds its
  toggle's (`Collapse East East`): the toggle stays exposed (it is `useGroupToggle`'s button), and
  the specs find a header by its text (`:text-is`). The drop indicator was placed by the app
  (`full-ui/drop-line.ts`), until D14 (Issue #22) gave it the core's line and the file went. Undo
  stores `PivotTableDocument`s and casts them back to `document.set`'s JSON payload type (the
  read-only document is the JSON the model loaded). The docs links of the metadata name the pages
  #8 writes (`/docs/getting-started`, `/docs/concepts/…`, `/docs/guides/…`).
- **The site export's decisions** (Issue #8). Contract **v1.9**, not v1.8: www's `CONTRACT.md` is
  v1.9 and the export refuses any other version where www is checked out (v1.9 only adds the optional
  `blocks`, which this project does not use). The getting-started pages follow Dockable's IA
  (`getting-started/introduction`, `installation`, `first-pivot-table`, `labels-and-formats`), so the
  `basic` example links `/docs/getting-started/first-pivot-table` instead of `/docs/getting-started`.
  Two guides beyond the Epic's list: `guides/field-controls` and `guides/drill-down`. The landing's
  showcase is `full-ui`. `examples/react`'s own dev server defaults to 5199 (5198 is Query
  Builder's).
- **Part hooks give `{ state, props }` plus their commands**: the props carry no value or handler of
  a control (a select, a checkbox, a search box are the app's), except the toggle's click.

## The Vue adapter

`@fragiola/pivot-table-vue` (Epic #12, Issue #10): the React adapter's public shape in Vue 3.5
(`../guidelines/components/primitives.md#in-vue-and-angular`, Query Builder's `packages/vue` as
the model): the same `PivotTable` namespace and part names, the same attributes and roles, the
core re-exported whole (`export *`; `tests/index.test.ts` fails on a shadowing or undocumented
export), the same subpaths (`/drag-and-drop` adds `DropIndicator` and `DragPreview`, `/virtualization`
`useVirtualWindow`, `/derive`, `/export` and `/aggregators/stats` re-export), and the same file
names under `components/`, `composables/` and `utils/`.

- **Primitives** (`src/components/`): components with `inheritAttrs: false` that merge the
  fallthrough attributes themselves (`utils/primitive.ts`, `utils/render.ts`): `as` (a tag or a
  component) and the `#render="{ props, state, children }"` scoped slot replace the element; plain
  `class`/`style` values merge under the structural style, whose keys win; listeners compose, the
  primitive's first; a template ref is the part's component (`$el` its element). React's children
  functions are default scoped slots: `Area` `v-slot="{ item }"`, `Cols` `{ rowIndex }`, `Rows`
  `{ row }`, `Row` `{ cell }`; `Field`, `Value`, `HeaderCell` and `Cell` give their state as the
  default slot's scope. `Root` takes React's props (`model`, or `config` / `default-config`,
  `records`, `fields`, `aggregators`, `features`, `create-id` for its own model; `page-size`,
  `pivot-table-ref`), `v-model:config` (`update:config` instead of `onConfigChange`) and
  `@announce`.
- **Composables** (`src/composables/`): React's part hooks with the same names, returning
  `{ state, props }` as computed refs (plus their commands); an entity argument is a value, a ref or
  a getter (`useField(() => props.field)`). `createPivotTableRef` / `usePivotTableRef` give a ref
  whose `current` is reactive. `typedPivotTable<T, F>()` (`src/typed.ts`, Data Grid's
  `typedDataGrid`) is the namespace typed by the registry and the features, what React writes as
  type arguments.
- **Per-cell subscriptions** (`src/utils/view-store.ts`, `src/composables/internal.ts`): one
  shallow-ref version per root, moved on every model commit and engine view change; each part's
  `computed` reads it and keeps its last object while it holds the same data (`share`, React's
  `utils/equal.ts`), so Vue renders only the parts whose value or attributes changed. The model's
  frozen state never enters Vue's reactivity (`toRaw` on what the root is given). Lists keep each
  item's object by key (`shareBy`) and call the slot per item through `MemoCall` (Query Builder's
  `memoSlot`: a template's stable slot is one function for the part's life), so a scroll or a
  collapse renders only what entered or moved. A post-flush watcher on the version calls
  `engine.adapter.flush()`. Gates: `tests/render-counts.test.ts` and the scroll test of
  `tests/virtualization.test.ts`, the same numbers as React's.
- **Tests** (`tests/`): React's suites in Vue (contract, keyboard, drag and drop, virtualization,
  render counts, composables, the index, a server render with `vue/server-renderer`), the apps as
  templates compiled at runtime (`vue/dist/vue.esm-bundler.js`), one component per slot so that
  every slot is stable, mounted with `@vue/test-utils` in jsdom.

### Decisions taken in Epic #12

- **`vue-tsc` on TypeScript 6.0.3 in `packages/vue`** (Issue #10). The Epic asks for `vue-tsc` on
  TypeScript 6 (vue-tsc does not run on TypeScript 7); Query Builder runs it only in its
  `examples/vue`, which comes with Issue #11 here. The package typechecks with `vue-tsc --noEmit`
  and builds its declarations on TypeScript 6.0.3. The smoke app's pins (`vue`, `vite`,
  `@vitejs/plugin-vue`, `vue-tsc`, `typescript`) were the package's devDependencies until
  `examples/vue` came (Issue #11): now they are `examples/vue`'s, what a Vue app installs, as Query
  Builder's (`@vitejs/plugin-vue` left `packages/vue`, which never used it).
- **A cell's content is a slot, not a memoized function** (Issue #10). React calls a cell's children
  function again only when its state changes (`MemoCall`). In Vue a cell renders its default slot
  when it renders (a collapse that only moves it), and an app component inside it renders again
  only when its props change, as Vue does for any child: the gate counts the app's `CellText`,
  never a wrapper per cell (one component instance fewer per cell).
- **The root's `@keydown` hears after the engine** (Issue #10). Vue binds an element's listeners
  before its template ref attaches the engine, so the root's own `keydown` listener (from the
  fallthrough attributes) is attached after the engine's: the app sees `defaultPrevented` on a key
  the table took, as React's delegated handler does.
- **A controlled `config` is put back after Vue's next flush** (Issue #10). React applies `config`
  at the next render; in Vue `update:config` is emitted and, after the flush that follows, a
  document the parent did not take (a one-way `:config`) is put back with `document.set`; with
  `v-model:config` the parent's new value is the model's document and nothing runs. The initial
  sync (and `records`) runs before mount, on the client only: a server render runs no command.
- **A field keeps the focus across a move by a registry** (Issue #10). Vue patches the areas in
  order, so a field's new element may mount before or after its old one unmounts: the store keeps
  each field's element, and an old element that had the focus gives it to the new one after the
  flush.
- **The Vue examples are SFCs, one component per slot level** (Issue #11, Query Builder's
  `examples/vue`). Each example is `index.vue` plus `table-row.vue` (a `Row`'s slot),
  `table-cell.vue` (the corner, the header and the cell parts), `header-cell.vue`,
  `group-toggle.vue` and its controls' SFCs: a slot nested in another slot or a `v-for` is a
  dynamic one, so each level is a component and every slot stays stable. `styles.ts` is React's
  (Vue's `CSSProperties` for React's, the only change, checked by `tests/examples.test.ts`); a
  state function of a style (`headerStyle(state)`) reads the state from `useHeaderCell` in the
  example's `header-cell.vue`, since a Vue part's `style` takes no function. React's contexts are
  `provide` / `inject` with an `InjectionKey` in a sibling `.ts` (`heatmap/scope.ts`,
  `drill-down/drill.ts`); a root with `:features` and no model of the app's is the typed
  namespace (`typedPivotTable<DefaultTypes, typeof FEATURES>()`, `large-data`), the Vue form of
  React's type arguments.
- **The Vue examples' kit is Fragiola UI over Reka UI** (Issue #11, `decisions.md#np-examples-styling`:
  Fragiola UI is React only). As Query Builder's and Calendar's: the theme, the palettes, `cn` and
  the class families are copies of `examples/react`'s vendored files (`tests/vendored.test.ts`), and
  the pieces the examples use are Vue ports over Reka UI 2.11.0 wearing the React kit's classes and
  `data-slot`s: Query Builder's badge, clickable, fields, text, checkbox, field, segmented control,
  select and switch, Calendar's dialog, popover and layer parts (the popover's content on
  `popup.content()`, this project's vendored version), and a new `kbd`. The switch takes its
  `Field.ChoiceRoot`'s control id, so `Field.Label` names it (Query Builder's checkbox did, its
  switch did not).
- **Vue's embed promotes drill-down's dialog** (Issue #11, `decisions.md#np-modal-overlays`):
  `src/embed/overlay-promotion.ts` is Calendar's Vue port (the same framework-free module; the
  kit's `Dialog.Portal` teleports a `dialog-portal` element into `<body>` while it is open).
- **The docs show Vue beside React** (Issue #11). Every page with framework code wraps each React
  snippet (and its React-only prose) in `<Framework name="react">` and follows it with a
  `<Framework name="vue">` of SFCs; a framework-neutral block imports the core
  (`@fragiola/pivot-table`), and one that names an adapter type or hook (`CellState`,
  `usePivotTable`) is written once per framework. `api/vue.mdx` (under "API: primitives", after
  Hooks) maps React's props and lists every part, composable and type of the Vue package;
  `tests/docs-reference.test.ts`'s Vue block keeps it equal to the sources. The site keywords
  trade `treegrid` for `vue` (eight at most, §2).

## The Angular adapter

`@fragiola/pivot-table-angular` (Epic #15, Issue #13): the React adapter's public shape in zoneless
Angular 22 (`../guidelines/components/primitives.md#in-vue-and-angular`,
`../guidelines/architecture/core-and-adapters.md#an-angular-adapter-without-zonejs`, Query Builder's
`packages/angular` as the model): the same parts, attributes and roles, the core re-exported whole
(`export *`; `tests/index.test.ts` fails on a shadowing or undocumented export), the same subpaths
as ng-packagr secondary entry points (`/drag-and-drop` adds `DropIndicator` and `DragPreview`, `/virtualization`
`injectVirtualWindow`, `/derive`, `/export` and `/aggregators/stats` re-export) plus the `internal`
entry the others share, and the same file names (`.directive.ts`) under `src/lib/directives/`,
`src/lib/inject/` and `src/lib/utils/`.

- **Directives** (`src/lib/directives/`, all in `PIVOT_TABLE` for a component's `imports`): one
  standalone attribute directive per part on the app's own element (that is Angular's `render`):
  `[pivotTableRoot]` (the model, or a bare attribute that makes its own from `[config]` /
  `[defaultConfig]`, `[records]`, `[fields]`, `[aggregators]`, `[features]`, `[createId]`; `[pageSize]`,
  `[pivotTableRef]`, `[(config)]`, `(announce)`), `[pivotTableAreas]`, `[pivotTableArea]`,
  `[pivotTableField]`, `[pivotTableValue]`, `[pivotTableTable]`, `[pivotTableHead]`,
  `[pivotTableBody]`, `[pivotTableRow]`, `[pivotTableCorner]`, `[pivotTableHeaderCell]`,
  `[pivotTableCell]`, and `[pivotTableGroupToggle]` (React's `useGroupToggle` on a button: Angular
  cannot spread props). React's children functions are structural templates: `*pivotTableAreaItem`
  (`let item`) inside an area, `*pivotTableCols` (`let rowIndex`) and `*pivotTableRows` (`let row`),
  whose template is the row's `tr`, `*pivotTableRowCell` (`let cell`) inside a row, and
  `*pivotTableDropIndicator` (`let drop`) and `*pivotTableDragPreview` (`let drag`) on
  `/drag-and-drop`. Every part's `state()` is a signal
  read through `exportAs` (`#c="pivotTableCell"`); the app's own attributes, classes, styles and
  listeners stay on its element. The parts write their attributes and structural style with
  effects (`internal/utils/part.ts`), never host bindings, so a change refreshes no app view.
- **Injection functions** (`src/lib/inject/`): React's hooks as `inject*` (`injectPivotTable`,
  `injectField`, `injectValue`, `injectHeaderCell`, `injectCell`, `injectGroupToggle`,
  `injectFieldFilter`, `injectValueControls`, `injectOrderControl`, `injectPivotTableRef`), each
  returning `{ state, props }` as signals plus its commands; an entity argument is a value or a
  getter. `createPivotTableRef`'s `current` is a signal read.
- **Zoneless rendering** (`root.directive.ts`): after a model commit or an engine view change the
  root renders in a microtask (`renderSoon`: `ApplicationRef.tick()` once per root and task, an error
  to the app's `ErrorHandler`, nothing once the application is destroyed), so a key press shows the
  new view before the next task (the tests wait for microtasks only). An `afterRenderEffect` on the
  store's version calls `engine.adapter.flush()` and puts back a document the app did not take.
- **Per-cell signals** (`internal/utils/view-store.ts`, `internal/utils/part.ts`): one version
  signal per root, moved on every commit and view change; each part's computed reads it and keeps
  its last object while it holds the same data (`share`, React's `equal.ts`), and the structural
  templates (`src/lib/utils/keyed-views.ts`) keep a view per item by key, its context reading the
  item from the list when the template reads it. Gates: `tests/render-counts.test.ts` and the scroll
  test of `tests/virtualization.test.ts`, React's numbers.
- **Tests** (`tests/`): React's suites in Angular (contract, keyboard, drag and drop,
  virtualization, render counts, injection functions, the index), OnPush standalone components
  compiled by `@analogjs/vite-plugin-angular` in jsdom, TestBed zoneless, a component per row and
  per cell (`tests/pivot-table.ts`), each counting its refreshes (`seen`).

### Decisions taken in Epic #15

- **`ngc` and ng-packagr on TypeScript 6.0.3 in `packages/angular`** (Issue #13, the Epic's stop
  condition): the Angular compiler supports `typescript >=6.0 <6.1`; the package typechecks with
  `ngc -p tsconfig.json` (strict templates, extended diagnostics as errors) and builds with
  ng-packagr, then `scripts/check-dist.ts` (Query Builder's) drops ng-packagr's manifests from
  `dist` and checks the bundles import only Angular, the core and the package. The pins are Query
  Builder's (Angular 22.2.6, `@angular/build` 22.2.7, ng-packagr 22.2.6, Analog 2.9.7); the smoke
  app took them from `packages/angular` until `examples/angular` came (Issue #14): now they are
  `examples/angular`'s, what an Angular app installs, as Vue's are `examples/vue`'s.
- **Source layout as Query Builder's** (Issue #13): the root entry in `src/` (`src/public-api.ts`,
  `src/lib/{directives,inject,utils}`), each secondary entry point a folder of its own at the
  package's root (`drag-and-drop/`, `virtualization/`, `derive/`, `export/`, `aggregators/stats/`),
  and what they share in `internal/utils/` (ng-packagr compiles an entry from its own folder,
  `decisions.md#np-source-layout`). `.changeset/config.json` counts those folders and
  `ng-package.json` as package changes.
- **Children functions are structural templates; their views refresh by component** (Issue #13).
  An embedded view's signal reads are its component's (Angular gives embedded views no reactive
  consumer of their own), so a component refreshes its embedded views together. The parts keep a
  view per item and give it the same objects while they hold the same data; an app that wants a
  row or a cell to refresh alone renders it in an OnPush component (`<td [pivotTableCell]="cell"
  appCell>`, `inject(PivotTableCell).state()`), as the tests and the docs do. With that, the gates
  have React's numbers (a collapse renders no cell content again; one filter value the changed
  cells only; a focus move the two stops; a drag frame the indicator once).
- **A template's context reads its item from the list, not a signal set by the effect** (Issue
  #13): the effect that creates and moves the views runs after its component's template, so an
  item written there would refresh the component twice; read through a getter of the current
  list by key, the template sees the new item in the same refresh.
- **The spacers are elements of the parts' own** (Issue #13): `*pivotTableRows` and
  `*pivotTableRowCell` create the `tr` and `td` spacers themselves (bound by effects, placed before
  the first row or column part's first DOM node and after the template's anchor), as React's and
  Vue's `Spacer` is the package's: the app's template stays its rows and cells.
- **A part's state before its inputs** (Issue #13, Query Builder's `beforeInputs`): a class binding
  on the part's own element (`[class.collapsed]="row.state().collapsed"`) runs before Angular sets
  the part's required input (NG0950); the state is a neutral fallback until then.
- **The root's `(keydown)` hears before the engine** (Issue #13): Angular registers a template's
  listeners on an element after the directive's constructor, and the engine attaches once its model
  is known, so a `(keydown)` on the root element itself runs first; a listener on an ancestor (or
  inside the table, which bubbles to it after) sees `defaultPrevented` on a key the table took, as
  React's and Vue's root listeners do. `tests/contract.test.ts` pins the ancestor's.
- **`[pivotTableGroupToggle]`, a directive beside `injectGroupToggle`** (Issue #13): React spreads
  the toggle's props on the app's button; Angular cannot spread, so the directive keeps them on the
  button and runs the click (Query Builder's controls are directives too).
- **No server render test** (Issue #13): Query Builder's Angular package has none; the server
  render of the part attributes is the core's (D7), tested by React and Vue. A bare root runs no
  command on the server (its controlled inputs sync in the browser only), as Vue's.
- **Read the injection functions' signals after the root's inputs are set** (Issue #13): a child's
  constructor runs before the root's inputs, so a model read there would be the one a bare root
  makes; templates, events and effects read the root's.
- **The bundle guard reads ng-packagr's maps and imports** (Issue #13): `scripts/check-bundle.ts`
  guards the Angular bundles (`ANGULAR_SUBPATHS`, the root `fesm2022/fragiola-pivot-table-angular.mjs`,
  sources by package folder, the `internal` bundle followed by name) and every entry's bare imports:
  no entry imports another subpath by name (`@fragiola/pivot-table/virtualization`, the adapter's own).
- **The Angular examples: a component per row, header and cell** (Issue #14, #13's decision on
  embedded views): each example's `index.ts` holds the root and the table, and its `tr`s are
  `<tr *pivotTableRows="let row" [pivotTableRow]="row.rowIndex" tableRow>`; `table-row.ts` stamps
  the row's parts (`*pivotTableRowCell`) with `[headerCell]` and `[tableCell]` OnPush components
  on the `th` and `td`, reading `inject(PivotTableHeaderCell).state` / `inject(PivotTableCell).state`.
  A header's indentation is a host `[style]` from a `computed` with an `equal` on `--depth`, so a
  focus move or a collapse refreshes no row. React's contexts are `InjectionToken`s in a sibling
  `.ts` (`heatmap/scope.ts` a `Signal<Scope>`, `drill-down/drill.ts`); a component standing for a
  fragment, or one in a `fill` example's height chain (`large-data`), is `host: { class: "contents" }`
  (the only host class the copies test allows). `controlled-and-persistence` writes `[config]` +
  `(configChange)` (it saves every change; the file shows the `[(config)]` form).
- **`styles.ts` is React's, a style type of its own** (Issue #14): Angular has no `CSSProperties`,
  so React's `import type { CSSProperties } from "react"` becomes a local
  `type CSSProperties = Record<string, string | number>` (what `[style]` takes);
  `tests/examples.test.ts` checks every copy through that one change.
- **The Angular kit is Query Builder's, Calendar's dialog and a new kbd** (Issue #14): badge,
  clickable, fields, text, checkbox, field, popover, segmented control, select and switch from Query
  Builder's `examples/angular`, the dialog and its layer parts from Calendar's, `kbd` (`kitKbd`,
  `kitKbdGroup`) new; the switch takes its `[kitFieldChoice]`'s control id, so the field's label
  names it (as Vue's). The embed is Calendar's Angular embed with its overlay promotion.
- **The heatmap spec polls the scope change** (Issue #14): a click on a scope radio updates an app
  signal, which zoneless Angular renders in its own scheduler's turn, after Playwright's `click`
  returns; the spec reads the count with `expect.poll` instead of once (no framework is slower to
  a person's eye).
- **The docs show Angular beside React and Vue** (Issue #14): a `<Framework name="angular">` after
  each `<Framework name="vue">`, standalone OnPush components with inline templates, the rows and
  cells components of their own; `api/angular.mdx` ("Angular directives", after "Vue primitives")
  maps React's props and lists every directive (selector, inputs, outputs, `exportAs`), structural
  template, injection function and type; `tests/docs-reference.test.ts`'s Angular block keeps it
  equal to the sources, and its subpath check covers `packages/angular/<subpath>/public-api.ts`. A
  `(keydown)` that must hear after the engine sits on an element around the root. The site keywords
  trade `crosstab` for `angular` (eight at most); the landing's title names the three frameworks.

## The site export

`site/` (Issue #8, from Query Builder's, itself Calendar's): `pnpm site:export --base /pivot-table
--out <dir>` writes what fragiola.com builds `/pivot-table` from, and `pnpm site:dev` serves the
embed with hot reload on **5199** for www in dev. Contract: `../www/CONTRACT.md` **v1.9**.

- **Files**: `project.json` (`frameworks: ["react", "vue", "angular"]`), `examples.json`
  (the levels `basics`, `interaction`, `data` and the five themes), `docs/config.json` (the sidebar:
  Getting started, Concepts, Guides, API: primitives, API: core, More), `docs/**/*.mdx`, `export.ts`
  (builds the packages and each framework's embed for `<base>/embed/<framework>/`, copies the docs,
  writes the manifest and the gallery config, then validates), `sources.ts` (what the export reads),
  `contract.ts` (the contract's types and checks), `dev.ts` + `dev-proxy.ts` (one Vite dev server per
  framework behind a dependency-free Node proxy).
- **The contract version** is read from `../www/CONTRACT.md` where www is checked out beside the
  repository (or above a worktree), else the pinned `CONTRACT_VERSION` (CI). A different version
  refuses the export ("update the export to it").
- **Tests**: `tests/contract.test.ts` (the export in memory as www checks it: frontmatter, SEO,
  vocabulary, links, headings, the landing's Hero order and showcase, the sidebar's IA, no public
  page naming a gap), `tests/docs-reference.test.ts` (the hand-written API pages against the
  sources: every export of the React package and its feature entries, each part's exact `## Props`
  and `## State` rows and part name, each hook's section and fields, every `get`/`is` key, model
  member, option, field, line and error code, every engine and feature key, the document's fields,
  every aggregator and subpath export, the React, Vue and Angular mirrors of the subpaths, every
  example linked and every example's `docs` link a page; its Vue and Angular blocks keep
  `api/vue.mdx` and `api/angular.mdx` equal to those packages), `tests/dev-proxy.test.ts`.
- **Docs**: no page lists a limitation or a missing feature; what is missing is tracked locally in
  `~/organizations/fragiola/todo/pivot-table.md`. `api/commands.mdx` is generated (`check:commands`).

## The examples

`examples/shared` (`examples-shared`, private, imports no framework) holds what every framework's
examples share; `examples/react` (`examples-react`) is the React embed app, `examples/vue`
(`examples-vue`, Epic #12) the Vue one, every example id in single-file components, and
`examples/angular` (`examples-angular`, Epic #15) the Angular one, in standalone components; `apps/playground`
renders the React examples in place. All from Query Builder's (itself Calendar's), with the guidelines'
`docs/site.md#examples`; `examples/react/src/examples/README.md` is the authoring guide.

- **Sixteen examples, one id each** (Epic #9), reused by Vue and Angular: `basics`: `basic`,
  `multiple-values`, `subtotals-and-collapse`, `tabular-layout`, `heatmap`, `sorting-and-orders`;
  `interaction`: `full-ui`, `drill-down`, `keyboard`, `large-data` (`fill`, 560 px), `rtl`; `data`:
  `derived-fields`, `custom-aggregator`, `export`, `controlled-and-persistence`, `undo-redo`. Each is
  `src/examples/<slug>/index.tsx` + `styles.ts` (+ siblings) with `examples/shared/src/meta/<slug>.ts`.
- **`_kit/`** (`tests/examples.test.ts` pins its files): `sales.ts` (the data set, generated by a
  seeded generator of our own: region, country, category, product, year, quarter, month, date,
  channel with a missing bucket, units, revenue; 1,200 records, `large-data` 100,000), `fields.ts`
  (the fields config and every word: field, key, aggregator, area, value labels), `format.ts`
  (`Intl.NumberFormat` / `DateTimeFormat`, cached per locale and style), `announce.ts` (the
  announcements in words), `undo.ts` (`UndoHistory` over `document.set`), `persist.ts`
  (`localStorage` with `validatePivotTable`). The kit imports only core names from the adapter.
- **Five themes** (`examples/shared/src/themes/`, values only): `light`, `dark`, `ide`, `paper`,
  `terminal`. Shape tokens `--pt-font`, `--pt-size`, `--pt-radius`, `--pt-field-radius`, `--pt-gap`,
  `--pt-cell-px`, `--pt-cell-py`, `--pt-indent`, `--pt-grid-width`, `--pt-grid-style`,
  `--pt-header-weight`, `--pt-header-case`, `--pt-toggle-size`, `--pt-drop-width`, `--pt-shadow`,
  `--pt-motion`, `--pt-focus-width`; per palette `--pt-line`, `--pt-header-bg`, `--pt-cell-bg`,
  `--pt-total-bg`, `--pt-hover-bg`, `--pt-heat` (the palette values are Query Builder's); the
  drag's accent per theme `--pt-drop`, `--pt-drop-bg`, `--pt-lift` (Issue #23). `tests/themes.test.ts` (each app) and `e2e/themes.spec.ts` hold the contract.
- **Fragiola UI is vendored** (`examples/react/scripts/vendor-fragiola.ts`, `pnpm --filter
  examples-react vendor`, committed copies, `#/` imports): badge, checkbox, clickable, dialog, field,
  input, kbd, popover, segmented-control, select, separator, switch, text and their dependencies.
- **The embed** (`examples/react/src/embed/`): `?id=&theme=`, the theme before paint, `ready` /
  `resize` / `theme` messages, and overlay promotion (`overlay-promotion.ts`, Calendar's port of
  `../ui`'s): drill-down's records dialog, opened from code by a cell, is promoted over the site's
  page. `EMBED_BASE` / `EMBED_OUT_DIR` build it for the site export (#8) and the e2e server.
  `examples/vue/src/embed/` and `examples/angular/src/embed/` are the same embed in Vue and in
  Angular (Calendar's), with the same protocol, markup and overlay promotion.
- **The Vue app** (`examples/vue`, Issue #11): each example is `src/examples/<slug>/index.vue` and
  its SFCs, `styles.ts`, the framework-free siblings and `_kit/` copied from React's (the Vue
  package for the React one), checked by `tests/examples.test.ts`; the Fragiola UI kit as Vue ports
  over Reka UI (`src/components`, `tests/vendored.test.ts`); `vue-tsc` on TypeScript 6.0.3 for its
  `typecheck`. Its versions are the Vue smoke app's pins (`check:package`).
- **The Angular app** (`examples/angular`, Issue #14, Query Builder's): each example is
  `src/examples/<slug>/index.ts` (default-exporting an OnPush standalone component) and its
  components, each row (`[tableRow]` on the `tr`), header (`[headerCell]`) and cell (`[tableCell]`)
  an OnPush component of its own on its element; `styles.ts`, the siblings and `_kit/` copied from
  React's, checked by `tests/examples.test.ts`; the kit as Angular directives and components
  (Query Builder's and Calendar's, a new `kbd`; `tests/vendored.test.ts`); zoneless, `ngc` on
  TypeScript 6.0.3 for its `typecheck`. Its versions are the Angular smoke app's pins.
- **E2E**: the shared specs (`examples/shared/e2e`: smoke with axe in the five themes and a Reset,
  the iframe protocol, the themes' shapes, `examples/<slug>.spec.ts`) run against
  `examples/react`'s production build (`examplesE2eConfig("react")`, port 4330, base
  `/pivot-table/embed/react/`), against `examples/vue`'s (`examplesE2eConfig("vue")`, port
  4331, base `/pivot-table/embed/vue/`) and against `examples/angular`'s
  (`examplesE2eConfig("angular")`, port 4332, base `/pivot-table/embed/angular/`). They reach the
  examples only through part attributes, roles, accessible names, text and test ids. React, Vue and
  Angular are the `COMPLETE_FRAMEWORKS`: a missing example fails. The playground's suite (`apps/playground/e2e`) renders every example and scenario in the
  shell and drives the fixtures: `fixtures/bare` (no feature, native elements: roles, keyboard,
  toggles, announcements, axe) and `fixtures/stress` (`dragAndDrop()` + `virtualization()` over
  20,000 records).

## Model rules

- **Every change is a command** in `src/commands/` (one file per entity, `defineCommand` with a
  description and the JSON Schemas of its payload and result, listed in `catalogue.ts`), typed in
  `command-types.ts`, schema and type tested equal in `tests/types/schemas.ts`. A new command
  updates the generated reference (`check:commands`) and has an example there that runs.
- **Every read is a key** in `src/state/queries.ts` (`GetMap`, `IsMap`); a new read is a new key,
  never a new method; the model's surface stays the verbs plus `use`, `subscribe`, `dispatch`.
- **Rules live in the commands**: refusals are results (`refused`, `not_found`), shared with the
  document's load through `document-rules.ts`; `can`/`check` run the same reducers on a dry run.
- **The computation is staged and runs on read** (`src/compute/`): a stage is memoised on the
  identity of its inputs, so a command only ever writes the document's parts it changes (sharing
  the rest); a stage's work is counted (`work.ts`) and a work-count test says which commands may
  run it.
- **A read keeps its result's identity** while its inputs are the same; a line keeps its identity
  while its node, kind, value and state are.

## Engine rules

- **The engine changes the model only through commands**, reaches the DOM only through the
  attached root (`ownerDocument`, `defaultView`), and its surface is the five verbs, `subscribe`
  (announcements) and `adapter` (`attach`, `flush`, `subscribe`, `setOptions`, `model`);
  `adapter.subscribe(listener, key)` hears a view key alone (`"drag-preview"`).
- **Every view state is an attribute or a key**: the tab stop (`tabindex`), `data-focused`, a
  drag's state, a window; a new read is a key on the engine, never a method.
- **Feature code lives only in its folder** (`src/features/<feature>/`, its subpath); the root never
  imports it (`scripts/check-bundle.ts`), the core reaches a feature only through the hook points,
  and the names a feature owns are in `FEATURE_KEYS`.
- **No layout read per frame**: a drag measures at its start, a window when a new line is rendered.
  The drop indicator's line and the drag preview's transform come from those rects (D14).

## Commands

| command | does |
|---|---|
| `pnpm install` | install dependencies (pnpm 12.22.0, `packageManager`) |
| `pnpm check` | Biome lint + format + assist (non-mutating), then `check:layout` and `check:commands` |
| `pnpm check:layout` | the source layout check (`scripts/check-layout.ts`, from Dockable through Query Builder): every tracked name kebab-case, a package's `src/` root holds only its entries |
| `pnpm check:commands` | builds the core and fails when `site/docs/api/commands.mdx` differs from what `packages/core/scripts/generate-command-docs.ts` writes from the catalogue (every example run on a sample); `pnpm --filter @fragiola/pivot-table generate:commands` rewrites it |
| `pnpm check:fix` | Biome check with auto-fix |
| `pnpm typecheck` | `pnpm -r typecheck` (TypeScript 7, no emit; `packages/vue` and `examples/vue`: `vue-tsc` on TypeScript 6.0.3; `packages/angular` and `examples/angular`: `ngc` on TypeScript 6.0.3, strict templates) |
| `pnpm test` | Vitest projects: `core` (node; jsdom per file with a docblock), `react`, `vue` and `angular` (jsdom, the core from its sources; the server test in node; Vue's templates compiled at runtime; Angular's components by the Analog plugin, TestBed zoneless), the examples apps' contract tests (`examples-shared`, `examples-react`, `examples-vue`, `examples-angular`, `playground`) and `site` (the repository's script tests) |
| `pnpm bench` | the benches (`**/*.bench.ts`), a report: no median fails it |
| `pnpm build` | `pnpm -r build` (tsdown), then `scripts/check-dts.ts` (no `any` in the built declarations) and `scripts/check-bundle.ts` (the bundle guard, the core's and the adapters' entries: the root carries no subpath's code, a subpath no other's, by source maps) |
| `pnpm size` | the min + gzip size of every public entry and built file, a report: after `pnpm build`; no size fails it |
| `pnpm check:package` | builds the packages, packs them with pnpm, checks the packed `exports` are the repo's without the source condition (only `types`/`import`/`default`, targets in `dist` and in the tarball), runs `publint --strict` and `attw --profile esm-only`, fails on a package neither the core nor in `ADAPTERS` (`scripts/check-package.ts`), checks an adapter pins the core at its exact version, and runs its smoke app (a scratch app outside the workspace that installs the adapter's tarball only, typechecks, builds and loads its dev server: React's a Vite + React app; Vue's a Vite + Vue app of single-file components checked by `vue-tsc` against the published types; Angular's a zoneless Vite + Angular app of standalone components checked by `ngc` with strict templates; React's pins the React package's devDependencies, Vue's examples/vue's, Angular's examples/angular's) |
| `pnpm changeset` | adds a changeset: every PR that changes what a package ships (`changedFilePatterns` in `.changeset/config.json`) carries one; every package is in one `fixed` group (`@fragiola/*`) |
| `pnpm release:version` | `changeset version`: only the release workflow runs it (`.github/workflows/release.yml`). Releasing: `docs/releasing.md` |
| `pnpm dev` | the playground (`apps/playground`, port 5173): every example in place with hot reload and the five themes, the scenarios, the fixtures |
| `pnpm site:export --base /pivot-table --out <dir>` | the site export (contract v1.9): builds the packages and the embed, writes the docs, manifest and gallery config, validates the output and exits non-zero on any problem; it only replaces a previous export |
| `pnpm site:dev` | the embeds with hot reload under `/pivot-table/embed/react/`, `/pivot-table/embed/vue/` and `/pivot-table/embed/angular/` behind one proxy on port 5199 (`--base`, `--port`), for www in dev |
| `pnpm e2e` | the Playwright suites, one after another: the playground's (`apps/playground`), then each examples app's (`examples/react`, `examples/vue`, `examples/angular`: each builds its embed against the packages' `dist`, so build them first); Chromium; `@playwright/test` 1.65.1 |

## CI

`.github/workflows/ci.yml` (its comment header describes every job) runs on pull requests and on a
manual run; a push to `main` runs no tests (main is what its PR tested), only the **Trigger www
build** job, which asks `fragiola/www` to rebuild fragiola.com (a `repository_dispatch` of type
`project-updated` with the slug `pivot-table`, with the `WWW_DISPATCH_TOKEN` secret: a fine-grained
token with Contents: read & write on `fragiola/www`; without it the step is skipped, not failed).
Every other job is `if: github.event_name != 'push'` (Changesets: pull requests only), or needs one
that is. Jobs:

- **Checks**: `pnpm check`, `typecheck`, `test`, `build`, then `size` and `bench`, both reports in
  the job summary, **never gates**: no size or time fails the job.
- **Package**: `pnpm check:package`.
- **Changesets**: `pnpm changeset status --since=origin/<base>`, skipped for `changeset-release/*`.
- **Changes** (`fetch-depth: 2`, `node scripts/e2e-suites.ts`, tested by
  `site/tests/e2e-suites.test.ts`): none for docs only (`site/docs/**`, `*.md`, `AGENTS.md`);
  `packages/react` or `examples/react`: the playground and examples react; `packages/vue` or
  `examples/vue`: examples vue; `packages/angular` or `examples/angular`: examples angular; any
  other path, and a manual run: every suite. It is an allow-list of what may skip; the diff uses
  `--no-renames`.
- **E2E (playground)** and **E2E (examples <framework>)** run in
  `mcr.microsoft.com/playwright:v<version>-noble` (`--user 1001`), its tag the version of
  `@playwright/test` the apps pin (1.65.1: `apps/playground`, `examples/shared`, `examples/react`, `examples/vue`, `examples/angular`),
  with no browser install. The examples job builds the packages first.
- **Site export** runs `pnpm site:export --base /pivot-table --out "$RUNNER_TEMP/site-export"`
  (no `../www` in CI: the pinned contract version).

`site/tests/ci-workflow.test.ts` checks the jobs, the Checks steps (reports, no gate), the trigger
and its skip, that every other job skips a push, that the Playwright image tag is the pinned
version, that no `playwright install` appears, and that no `size-budgets.json` exists. Pushing a
change under `.github/workflows/` needs a token with the `workflow` scope, or a push over SSH.

## Releasing

**Releasing is a merge.** Changesets versions the four packages together (one `fixed` group) and
`.github/workflows/release.yml` publishes them over npm trusted publishing (OIDC, provenance, no
token) when the Version Packages PR is merged. A PR that changes what a package ships
(`changedFilePatterns` in `.changeset/config.json`) adds a changeset (`pnpm changeset`); while
`0.x`, a break is a `minor`, anything else a `patch`. Never run `npm`, `pnpm` or `changeset`
publish by hand: the stubs and `npm trust` of the first release are the maintainer's steps
(`docs/releasing.md`, which also covers adding a package and a failed publish).

## Repository layout

```
packages/core/      @fragiola/pivot-table   src/<domain>/: schema, document, fields, aggregators (aggregators/stats is
                                            its subpath), compute, commands, state, model, attributes, engine,
                                            features (features/drag-and-drop and features/virtualization are their
                                            subpaths), derive and export (their subpaths); tests/
                                            mirroring src/ (tests/engine/render.ts: the tests' adapter),
                                            tests/guard.test.ts, tests/types/ (compiled only), *.bench.ts;
                                            scripts/generate-command-docs.ts
apps/playground/    playground              src/ (the shell, its catalog, scenarios/), fixtures/bare and fixtures/stress,
                                            e2e/ (shell, fixture, stress), tests/
examples/shared/    examples-shared         src/meta/<slug>.ts, src/themes/, src/embed/messages.ts, scripts/
                                            (examples finder, manifest, loader generator), e2e/ (every spec), tests/
examples/react/     examples-react          src/examples/<slug>/ and _kit/, src/embed/ (main, overlay promotion),
                                            src/components|lib|styles (vendored Fragiola UI), scripts/vendor-fragiola.ts,
                                            tests/ (examples, themes)
examples/vue/       examples-vue            src/examples/<slug>/ (index.vue and SFCs) and _kit/, src/embed/ (main,
                                            overlay promotion), src/components (the Fragiola UI kit over Reka UI),
                                            src/lib|styles (copies of React's), tests/ (examples, themes, vendored)
examples/angular/   examples-angular        src/examples/<slug>/ (index.ts and its standalone components) and _kit/,
                                            src/embed/ (main, overlay promotion), src/components (the Fragiola UI kit
                                            as Angular directives and components), src/lib|styles (copies of React's),
                                            tests/ (examples, themes, vendored)
packages/react/     @fragiola/pivot-table-react  src/: components/, hooks/, utils/, parts.ts, context.ts, and the
                                            subpaths drag-and-drop/, virtualization/, derive/, export/,
                                            aggregators/stats/; tests/ by behaviour (pivot-table.tsx: the
                                            tests' app; render-counter.ts)
packages/vue/       @fragiola/pivot-table-vue  src/: components/, composables/, utils/, parts.ts, typed.ts,
                                            context.ts, and the same subpaths as React's; tests/ by
                                            behaviour (pivot-table.ts: the tests' app as templates;
                                            render-counter.ts)
packages/angular/   @fragiola/pivot-table-angular  src/public-api.ts, src/lib/: directives/, inject/, utils/,
                                            pivot-table.ts (PIVOT_TABLE); internal/ (the shared entry),
                                            drag-and-drop/, virtualization/, derive/, export/,
                                            aggregators/stats/ (secondary entry points, ng-package.json
                                            each); scripts/check-dist.ts; tests/ by behaviour
                                            (pivot-table.ts: the tests' app; drag-layout.ts)
site/               site                    project.json, examples.json, export.ts, sources.ts, contract.ts, dev.ts,
                                            dev-proxy.ts; docs/ (config.json, index.mdx, getting-started/, concepts/,
                                            guides/, api/ with the generated commands.mdx); tests/ (contract, docs
                                            reference, dev proxy, and the script tests: layout, e2e selection, CI
                                            workflow, size report, bundle guard, package check)
scripts/                                    check-layout, check-dts, check-bundle, check-package, e2e-suites,
                                            source-condition, built-files, size-report, exported-names
.changeset/                                 config.json and the pending changesets (one `fixed` group)
.github/workflows/ci.yml                    Checks, Package, Changesets, Changes, E2E, Site export, Trigger www build
.github/workflows/release.yml               Version Packages PR, then pack, check --tarballs and publish over
                                            OIDC from the `npm` environment
docs/releasing.md                           the release runbook
```

## Provenance

`../references/react-pivottable` (**v0.11.1, MIT**, "Copyright (c) 2017-2024 Plotly Technologies
Inc.") is a **read-only behaviour reference**. Ground rule 1 of Epic #5, verbatim:

> **References are references only.** `references/<ref>` is studied to understand features,
> behaviour, edge cases and how things work. **Nothing is copied from it**: no code, no files, no
> types, no tests, no CSS, no docs text, no API copied as is, not even "adapted" or translated
> snippets. The model, API, primitives and implementation are Fragiola's own, designed from the
> guidelines. Upstream tests and issues describe behaviour to reproduce with our own tests. Record
> the references in `AGENTS.md` ("Provenance"), with this rule.

- **Taken as behaviour:** the feature set summarised in Epic #5: fields dragged between an unused
  area, the rows and the columns; grouping a flat record set (objects, or arrays with a header
  row) into row and column keys with row, column and grand totals; the built-in aggregators
  (counts, unique counts and lists, sum, average, median, variance and deviation, min, max, first,
  last, sum over sum, fractions of the total, row or column) with 0, 1 or 2 input fields; value
  filters per field (include or exclude, a search over distinct values, "only this value"); key
  ordering (natural sort of mixed numbers and strings, explicit orders per field) and ordering by
  a value's totals in either direction; hidden fields and fields kept out of an area; derived
  fields (bins, date parts); heatmap colour scales over all, a row or a column (here: data only);
  the table exported as TSV.
- **Left behind on purpose:** its CSS (headless parts instead); the renderers and Plotly charts
  (the app's: an example may chart `get("table")`); US-English text and number formats (no text,
  no formatting: D9); `react-draggable` and `sortablejs` (Pointer Events and a keyboard move
  instead, D10); the string coercion of `null` and missing attributes (a distinct missing bucket,
  D1); a full recompute of everything on every change (the staged computation, D4); quadratic
  unique counts (`Set`s); the function-callback data input (an array covers it).

Code reused from another Fragiola project carries the lighter header
`// From Query Builder (fragiola/query-builder, <path>), same author and licence.` (or Dockable's,
Calendar's, ...), which may name the project it came from before.

## Conventions

- Biome: 4-space indent, double quotes, LF, trailing newline, organized imports.
- **Source layout** (`../guidelines/repository.md#source-layout`; `pnpm check:layout` enforces
  it): every file and folder name is kebab-case (the kebab-case of its main export); the root of a
  package's `src/` holds only its entries (`index.ts`, ...); the core has one folder per domain and
  one per subpath, and its `tests/` mirror `src/`. An entry imports each module directly: no barrel
  files.
- A helper lives in the domain folder that uses it, and moves to a shared folder only when two
  domains need it.
- TypeScript strict with `noUncheckedIndexedAccess` and `verbatimModuleSyntax`. Do not relax it.
- Pin dependencies to exact versions published at least 7 days ago (`npm view <pkg> time`); the
  toolchain follows `../query-builder`'s versions.
- Commits are gitmoji-conventional: `✨ feat(core): …`, `🐛 fix(core): …`, `✅ test(core): …`,
  `🔧 chore: …`, `👷 ci: …`, `📝 docs: …`. Branches `<type>/epic-<n>-…`, worktrees under
  `.worktrees/`.
- Code, docs, commit messages, issues and pull requests in English.
- Every exported member has a one-line `/** … */`; a file opens with a `//` header when its
  purpose or a design choice is not obvious from its name.

## Type safety

- **No `any` in public types.** The guard test checks the core's exported declarations, and
  `pnpm build` checks every package's emitted `.d.ts` (`scripts/check-dts.ts`).
- **Result objects, not throws**, for anything a caller can get wrong: a command returns
  `{ ok: true, value } | { ok: false, error }`; only loading an invalid document throws
  (`PivotTableValidationError`).
- **Schemas and types are tested together**: every command's payload and result schema, and the
  document schema, is checked equal to its TypeScript type (`packages/core/tests/types/`).

## Code quality

Every change keeps the packages simple and fast. Before writing code:

- **Reuse first.** Logic needed twice becomes one function.
- **The core grows only for the pivot table's own job.** Labels, formats, announcement text,
  persistence, charts and controls are the app's.
- **Simple over clever.** No flag that duplicates other state, no defensive branch that cannot
  happen, no wrapper with a single caller unless its name says something the code does not.
- **Hot paths do work proportional to the change**: a collapse touches no accumulator, an
  aggregator change does not regroup, an order change does not re-aggregate (D4); the work-count
  tests say so.
- **Tests share their setup**, never a copy.
