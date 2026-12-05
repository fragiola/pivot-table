# @fragiola/pivot-table-angular

The Angular adapter of [Fragiola Pivot Table](https://fragiola.com/pivot-table): standalone,
zoneless attribute directives you put on your own elements (`PIVOT_TABLE`: `[pivotTableRoot]`,
`[pivotTableAreas]`, `[pivotTableArea]` with its `*pivotTableAreaItem` template, `[pivotTableField]`,
`[pivotTableValue]`, `[pivotTableTable]`, `[pivotTableHead]` with `*pivotTableCols`,
`[pivotTableBody]` with `*pivotTableRows`, `[pivotTableRow]` with its `*pivotTableRowCell` template,
`[pivotTableCorner]`, `[pivotTableHeaderCell]`, `[pivotTableCell]`, `[pivotTableGroupToggle]`, and
`*pivotTableDropIndicator` and `*pivotTableDragPreview` on `/drag-and-drop`), their state as signals through `exportAs`, and
injection functions (`injectPivotTable`, `injectField`, `injectValue`, `injectHeaderCell`,
`injectCell`, `injectGroupToggle`, `injectFieldFilter`, `injectValueControls`,
`injectOrderControl`, `injectPivotTableRef`, and `injectVirtualWindow` on `/virtualization`) over
`@fragiola/pivot-table`, which it re-exports whole, with the core's `/derive`, `/export` and
`/aggregators/stats` on the same subpaths. `[(config)]` follows the document. Every part reads its
own slice through signals and writes its attributes by an effect: changing a filter refreshes only
the cells whose value changed. It ships no CSS, no text and no controls of its own: the filter
menus, pickers and buttons are yours, wired by the injection functions.

```sh
pnpm add @fragiola/pivot-table-angular
```

Documentation: **<https://fragiola.com/pivot-table>**. ESM only.

MIT licence.
