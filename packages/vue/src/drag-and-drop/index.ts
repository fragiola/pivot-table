// The entry of @fragiola/pivot-table-vue/drag-and-drop: the drag and drop feature
// (`dragAndDrop()`, the core's) and what shows its place: `DropIndicator`. A pivot table that
// never imports it does not ship them.
export * from "@fragiola/pivot-table/drag-and-drop";
export {
    DropIndicator,
    type DropIndicatorProps,
    type DropIndicatorSlots,
    type DropIndicatorState,
} from "./drop-indicator";
