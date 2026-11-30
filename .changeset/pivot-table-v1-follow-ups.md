---
"@fragiola/pivot-table": minor
"@fragiola/pivot-table-react": minor
"@fragiola/pivot-table-vue": minor
"@fragiola/pivot-table-angular": minor
---

The v1 follow-ups. A refused command inside a `batch` reports its error path under `/commands/<i>`. `value-scale-by` spans every leaf, collapsed or not, so a collapse keeps a heatmap's colours. `bin()` rounds its bounds to the width's decimals. `PartAttributes` types numeric attributes as numbers and flags as `""` (`NumberAttributes`, `FlagAttributes`, `TextAttributes`), and a feature's `run` and `get` handlers take their types from its declared keys. `engine.adapter.setOptions` applies a new `pageSize` to the same engine, which every root now does. The adapters add a subscribing read hook: `usePivotTableState(selector, { isEqual, model })` in React and Vue, `injectPivotTableState` in Angular.

The drag's presentation (D14). `DropIndicator` is now placed by the core: `style-by { part: "drop-indicator", area }` gives a line in the gap where the field would land (before the target item, after the last, at the start of an empty area; logical, so right-to-left areas need nothing), from the rects measured at the drag's start, with `data-orientation` for the line's direction; the app's `style` merges over it. This replaces the old contract where the indicator set no geometry: an app that positioned it by hand should drop that code (or override the properties through `style`) and keep its area `position: relative`. A new `DragPreview` part (`*pivotTableDragPreview` in Angular) follows the pointer during a pointer drag, the field as its state, through `style-by { part: "drag-preview" }` (a fixed transform) and the engine's new `"drag-preview"` view key (`engine.adapter.subscribe(listener, key)`), so a pointer move renders only the preview. In a right-to-left root the keyboard drag mirrors its horizontal arrows: ArrowLeft goes to the next place, ArrowRight to the previous one.
