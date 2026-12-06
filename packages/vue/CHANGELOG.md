# @fragiola/pivot-table-vue

## 0.1.1

### Patch Changes

- Updated dependencies [[`42f1749`](https://github.com/fragiola/pivot-table/commit/42f1749a06c742b30dc1ff60db2235eedcd58a0f)]:
  - @fragiola/pivot-table@0.1.1

## 0.1.0

### Minor Changes

- [#25](https://github.com/fragiola/pivot-table/pull/25) [`dad78e2`](https://github.com/fragiola/pivot-table/commit/dad78e24a204caa114e02a746230a5f77120850e) Thanks [@maurodesouza](https://github.com/maurodesouza)! - The v1 follow-ups. A refused command inside a `batch` reports its error path under `/commands/<i>`. `value-scale-by` spans every leaf, collapsed or not, so a collapse keeps a heatmap's colours. `bin()` rounds its bounds to the width's decimals. `PartAttributes` types numeric attributes as numbers and flags as `""` (`NumberAttributes`, `FlagAttributes`, `TextAttributes`), and a feature's `run` and `get` handlers take their types from its declared keys. `engine.adapter.setOptions` applies a new `pageSize` to the same engine, which every root now does. The adapters add a subscribing read hook: `usePivotTableState(selector, { isEqual, model })` in React and Vue, `injectPivotTableState` in Angular.
  
  The drag's presentation (D14). `DropIndicator` is now placed by the core: `style-by { part: "drop-indicator", area }` gives a line in the gap where the field would land (before the target item, after the last, at the start of an empty area; logical, so right-to-left areas need nothing), from the rects measured at the drag's start, with `data-orientation` for the line's direction; the app's `style` merges over it. This replaces the old contract where the indicator set no geometry: an app that positioned it by hand should drop that code (or override the properties through `style`) and keep its area `position: relative`. A new `DragPreview` part (`*pivotTableDragPreview` in Angular) follows the pointer during a pointer drag, the field as its state, through `style-by { part: "drag-preview" }` (a fixed transform) and the engine's new `"drag-preview"` view key (`engine.adapter.subscribe(listener, key)`), so a pointer move renders only the preview. In a right-to-left root the keyboard drag mirrors its horizontal arrows: ArrowLeft goes to the next place, ArrowRight to the previous one.

- [#18](https://github.com/fragiola/pivot-table/pull/18) [`be2959b`](https://github.com/fragiola/pivot-table/commit/be2959b733e820b5a4cfa8737aab27fd4df9821d) Thanks [@maurodesouza](https://github.com/maurodesouza)! - `@fragiola/pivot-table-vue`: the React adapter's public shape in Vue 3.5. The `PivotTable` primitives (`Root`, `Areas`, `Area`, `Field`, `Value`, `Table`, `Head`, `Body`, `Cols`, `Rows`, `Row`, `Corner`, `HeaderCell`, `Cell`) with `as`, the `#render` scoped slot and plain `class`/`style`; the composables (`usePivotTable`, `useField`, `useValue`, `useHeaderCell`, `useCell`, `useGroupToggle`, `useFieldFilter`, `useValueControls`, `useOrderControl`) returning `{ state, props }`; `createPivotTableRef` and `usePivotTableRef`; `typedPivotTable<T, F>()`; `v-model:config`, `records` and `@announce` on the root; per-cell subscriptions; `DropIndicator` on `/drag-and-drop`, `useVirtualWindow` on `/virtualization`, and the core re-exported with its `/derive`, `/export` and `/aggregators/stats`.

### Patch Changes

- [#26](https://github.com/fragiola/pivot-table/pull/26) [`7eaa0fc`](https://github.com/fragiola/pivot-table/commit/7eaa0fca12ba3c01889b4e10746a648b74ca13ca) Thanks [@maurodesouza](https://github.com/maurodesouza)! - The READMEs say how to install each package and link the documentation on fragiola.com.
- Updated dependencies [[`0e59fb2`](https://github.com/fragiola/pivot-table/commit/0e59fb22ed552bd60820fa3a56899c113b87aa22), [`46985c7`](https://github.com/fragiola/pivot-table/commit/46985c74520c6620c9a8a34517112d88f58efd16), [`78a3a39`](https://github.com/fragiola/pivot-table/commit/78a3a39a107e760a0905b7625fdff4f623a40382), [`1529431`](https://github.com/fragiola/pivot-table/commit/1529431ef5bb527971d9ce7d0e73f2787d1299e3), [`7eaa0fc`](https://github.com/fragiola/pivot-table/commit/7eaa0fca12ba3c01889b4e10746a648b74ca13ca), [`256b505`](https://github.com/fragiola/pivot-table/commit/256b5054b33ce1cb619f03217b0e25a26f4179c1), [`98ec521`](https://github.com/fragiola/pivot-table/commit/98ec521af457afa04f786e736f1d9a6890fa0b48), [`dad78e2`](https://github.com/fragiola/pivot-table/commit/dad78e24a204caa114e02a746230a5f77120850e)]:
  - @fragiola/pivot-table@0.1.0
