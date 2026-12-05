# @fragiola/pivot-table

The framework-free core of [Fragiola Pivot Table](https://fragiola.com/pivot-table): a headless,
accessible pivot table. It holds the pivot configuration document and its JSON Schema, the records
source and the fields configuration, the aggregators, the staged computation of the row and column
trees with subtotals and totals, the model and its commands, and the engine that binds one pivot
table on screen to the DOM (keyboard, focus, part attributes). Drag and drop and virtualization are
opt-in features; derived fields and exports are pure functions on their own subpaths. It ships no
CSS, no text and no framework code: the React, Vue and Angular adapters render it.

```sh
pnpm add @fragiola/pivot-table
```

Documentation: **<https://fragiola.com/pivot-table>**. ESM only.

MIT licence.
