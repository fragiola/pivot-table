# @fragiola/pivot-table-vue

The Vue adapter of [Fragiola Pivot Table](https://fragiola.com/pivot-table): composable, headless
primitives (`PivotTable.Root`, `Areas`, `Area`, `Field`, `Value`, `Table`, `Head`, `Body`, `Cols`,
`Rows`, `Row`, `Corner`, `HeaderCell`, `Cell`, and `DropIndicator` and `DragPreview` on
`/drag-and-drop`) with `as`
and the `#render` scoped slot, and composables (`usePivotTable`, `useField`, `useValue`,
`useHeaderCell`, `useGroupToggle`, `useCell`, `useFieldFilter`, `useValueControls`,
`useOrderControl`, and `useVirtualWindow` on `/virtualization`) returning `{ state, props }`, over
`@fragiola/pivot-table`, which it re-exports whole, with the core's `/derive`, `/export` and
`/aggregators/stats` on the same subpaths. `v-model:config` follows the document;
`typedPivotTable<T, F>()` types the primitives by your registry. Every cell subscribes to its own
value: changing a filter re-renders only the cells whose value changed. It ships no CSS, no text and
no controls of its own: the filter menus, pickers and buttons are yours, wired by the composables.

```sh
pnpm add @fragiola/pivot-table-vue
```

Documentation: **<https://fragiola.com/pivot-table>**. ESM only.

MIT licence.
