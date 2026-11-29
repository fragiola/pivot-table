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
| `site` | `site`, private | the repository's script tests today; the site export (fragiola.com/pivot-table, contract v1.8) and the docs from the React Epic | |

Today `packages/core` (its skeleton: the `Scalar` type and `PIVOT_TABLE_DOCUMENT_VERSION`) and
`site` (its script tests) exist.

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

## Decisions (D1–D13)

The decisions of Epic #5. A change that breaks one is a decision for the maintainer.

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
  across the areas in order (refused places skipped), Enter or Space drops, Escape cancels, Tab
  cancels and leaves; announcements as data (`{ kind, field, to? }`). `virtualization()`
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
  `../www/CONTRACT.md` **v1.8** (`CONTRACT_VERSION` `"1.8"`), dev port **5199**. Not now:
  `release.yml`, npm publishing, `npm trust`, `0.0.0` stubs.
- **D13 Repository visibility.** `fragiola/pivot-table` is public (it already existed so; www
  clones it to build fragiola.com).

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

## Commands

| command | does |
|---|---|
| `pnpm install` | install dependencies (pnpm 12.22.0, `packageManager`) |
| `pnpm check` | Biome lint + format + assist (non-mutating), then `check:layout` |
| `pnpm check:layout` | the source layout check (`scripts/check-layout.ts`, from Dockable through Query Builder): every tracked name kebab-case, a package's `src/` root holds only its entries |
| `pnpm check:fix` | Biome check with auto-fix |
| `pnpm typecheck` | `pnpm -r typecheck` (TypeScript 7, no emit) |
| `pnpm test` | Vitest projects: `core` (node; jsdom per file with a docblock) and `site` (the repository's script tests) |
| `pnpm bench` | the benches (`**/*.bench.ts`), a report: no median fails it |
| `pnpm build` | `pnpm -r build` (tsdown), then `scripts/check-dts.ts` (no `any` in the built declarations) and `scripts/check-bundle.ts` (the bundle guard: the root carries no subpath's code, a subpath no other's, by source maps) |
| `pnpm size` | the min + gzip size of every public entry and built file, a report: after `pnpm build`; no size fails it |
| `pnpm check:package` | builds the packages, packs them with pnpm, checks the packed `exports` are the repo's without the source condition (only `types`/`import`/`default`, targets in `dist` and in the tarball), runs `publint --strict` and `attw --profile esm-only`, and fails on a package neither the core nor in `ADAPTERS` (`scripts/check-package.ts`) |
| `pnpm changeset` | adds a changeset: every PR that changes what a package ships (`changedFilePatterns` in `.changeset/config.json`) carries one; every package is in one `fixed` group (`@fragiola/*`) |
| `pnpm release:version` | `changeset version`: only a release workflow runs it (none yet: releasing comes after the user validates the library on fragiola.com) |
| `pnpm e2e` | the Playwright suites of the apps and examples (none until the React Epic) |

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
  `@playwright/test` the apps pin (1.65.1 planned until the React Epic pins it), with no browser
  install. Both are skipped until the playground and an examples app exist.
- **Site export** runs `pnpm site:export --base /pivot-table --out "$RUNNER_TEMP/site-export"` once
  `site/export.ts` exists.

`site/tests/ci-workflow.test.ts` checks the jobs, the Checks steps (reports, no gate), the trigger
and its skip, that every other job skips a push, that the Playwright image tag is the pinned
version, that no `playwright install` appears, and that no `size-budgets.json` exists. Pushing a
change under `.github/workflows/` needs a token with the `workflow` scope, or a push over SSH.

## Repository layout

```
packages/core/      @fragiola/pivot-table   src/<domain>/ (document today) and one folder per subpath as they come
                                            (features/drag-and-drop, features/virtualization, derive, export,
                                            aggregators/stats); tests/ mirroring src/, tests/guard.test.ts
site/               site                    tests/ (the script tests: layout, e2e selection, CI workflow, size
                                            report, bundle guard, package check)
scripts/                                    check-layout, check-dts, check-bundle, check-package, e2e-suites,
                                            source-condition, built-files, size-report
.changeset/                                 config.json and the pending changesets
.github/workflows/ci.yml                    Checks, Package, Changesets, Changes, E2E, Site export, Trigger www build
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
