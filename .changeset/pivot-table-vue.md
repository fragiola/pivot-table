---
"@fragiola/pivot-table-vue": minor
---

`@fragiola/pivot-table-vue`: the React adapter's public shape in Vue 3.5. The `PivotTable` primitives (`Root`, `Areas`, `Area`, `Field`, `Value`, `Table`, `Head`, `Body`, `Cols`, `Rows`, `Row`, `Corner`, `HeaderCell`, `Cell`) with `as`, the `#render` scoped slot and plain `class`/`style`; the composables (`usePivotTable`, `useField`, `useValue`, `useHeaderCell`, `useCell`, `useGroupToggle`, `useFieldFilter`, `useValueControls`, `useOrderControl`) returning `{ state, props }`; `createPivotTableRef` and `usePivotTableRef`; `typedPivotTable<T, F>()`; `v-model:config`, `records` and `@announce` on the root; per-cell subscriptions; `DropIndicator` on `/drag-and-drop`, `useVirtualWindow` on `/virtualization`, and the core re-exported with its `/derive`, `/export` and `/aggregators/stats`.
