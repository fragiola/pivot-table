// The whole core, so that an Angular app installs and imports one package. A local export would
// silently shadow a core name of the same spelling: tests/index.test.ts fails on one.
export * from "@fragiola/pivot-table";
export type {
    Attributes,
    PivotTableContext,
    PivotTableInstance,
    StyleRecord,
} from "@fragiola/pivot-table-angular/internal";
export {
    type AreaState,
    PivotTableArea,
} from "./lib/directives/area.directive";
export {
    type AreaItemContext,
    PivotTableAreaItem,
} from "./lib/directives/area-item.directive";
export {
    type AreasState,
    PivotTableAreas,
} from "./lib/directives/areas.directive";
export {
    type BodyState,
    PivotTableBody,
} from "./lib/directives/body.directive";
export { PivotTableCell } from "./lib/directives/cell.directive";
export {
    type ColsContext,
    PivotTableCols,
} from "./lib/directives/cols.directive";
export {
    type CornerState,
    PivotTableCorner,
} from "./lib/directives/corner.directive";
export { PivotTableField } from "./lib/directives/field.directive";
export { PivotTableGroupToggle } from "./lib/directives/group-toggle.directive";
export {
    type HeadState,
    PivotTableHead,
} from "./lib/directives/head.directive";
export { PivotTableHeaderCell } from "./lib/directives/header-cell.directive";
export {
    PivotTableRoot,
    type RootState,
} from "./lib/directives/root.directive";
export { PivotTableRow, type RowState } from "./lib/directives/row.directive";
export {
    PivotTableRowCell,
    type RowCellContext,
} from "./lib/directives/row-cell.directive";
export {
    type BodyRow,
    PivotTableRows,
    type RowsContext,
} from "./lib/directives/rows.directive";
export {
    PivotTableTable,
    type TableState,
} from "./lib/directives/table.directive";
export { PivotTableValue } from "./lib/directives/value.directive";
export {
    createPivotTableRef,
    type PivotTableHandle,
    type PivotTableRef,
} from "./lib/inject/create-pivot-table-ref";
export {
    type CellState,
    type InjectCellResult,
    injectCell,
    type ValueGridCell,
} from "./lib/inject/inject-cell";
export {
    type FieldState,
    type InjectFieldResult,
    injectField,
} from "./lib/inject/inject-field";
export {
    type FieldFilterState,
    type InjectFieldFilterResult,
    injectFieldFilter,
} from "./lib/inject/inject-field-filter";
export {
    type GroupToggleState,
    type InjectGroupToggleResult,
    injectGroupToggle,
    type ToggleGroup,
} from "./lib/inject/inject-group-toggle";
export {
    type HeaderCellState,
    type HeaderGridCell,
    type InjectHeaderCellResult,
    injectHeaderCell,
} from "./lib/inject/inject-header-cell";
export {
    type InjectOrderControlResult,
    injectOrderControl,
    type OrderControlState,
} from "./lib/inject/inject-order-control";
export {
    type InjectPivotTableResult,
    injectPivotTable,
} from "./lib/inject/inject-pivot-table";
export { injectPivotTableRef } from "./lib/inject/inject-pivot-table-ref";
export {
    type InjectPivotTableStateOptions,
    injectPivotTableState,
} from "./lib/inject/inject-pivot-table-state";
export {
    type InjectValueResult,
    injectValue,
    type ValueState,
} from "./lib/inject/inject-value";
export {
    type InjectValueControlsResult,
    injectValueControls,
    type ValueControlsState,
} from "./lib/inject/inject-value-controls";
export type { ValueOrGetter } from "./lib/inject/internal";
export { PIVOT_TABLE } from "./lib/pivot-table";
