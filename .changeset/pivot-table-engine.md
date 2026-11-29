---
"@fragiola/pivot-table": minor
---

The engine and the feature registry: the part attributes of every part as model keys (`root-attributes`, `part-attributes-by`, `row-attributes-by`, `header-attributes-by`, `cell-attributes-by`, `toggle-attributes-by`, `area-attributes-by`, `field-attributes-by`, `value-attributes-by`), the table as a grid with its spans (`grid`, `row-cells-by`), `createPivotTableEngine` (one tab stop with a roving focus over the headers and cells, the keyboard of the compact treegrid and the tabular grid, focus kept across a collapse, a filter or a field move, announcements as data), `defineFeature` with the engine hook points, `dragAndDrop()` on `@fragiola/pivot-table/drag-and-drop` (pointer and keyboard moves of the fields between the areas) and `virtualization()` on `@fragiola/pivot-table/virtualization` (row and column windows with measured sizes, ARIA counts and indexes, sticky headers by structural style).
