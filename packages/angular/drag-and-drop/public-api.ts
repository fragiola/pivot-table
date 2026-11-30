// @fragiola/pivot-table-angular/drag-and-drop: the drag and drop feature (`dragAndDrop()`, the
// core's, re-exported) and what shows its place: `*pivotTableDropIndicator`. A pivot table that
// never imports it does not ship them.
export * from "@fragiola/pivot-table/drag-and-drop";
export {
    DropIndicator,
    type DropIndicatorContext,
    type DropIndicatorState,
} from "./drop-indicator.directive";
