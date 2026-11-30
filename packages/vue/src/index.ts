// The whole core, so that a Vue app installs and imports one package. A local export would
// silently shadow a core name of the same spelling: tests/index.test.ts fails on one.
export * from "@fragiola/pivot-table";
export type { AreaProps, AreaSlots, AreaState } from "./components/area";
export type { AreasProps, AreasSlots, AreasState } from "./components/areas";
export type { BodyProps, BodySlots, BodyState } from "./components/body";
export type { CellProps, CellSlots } from "./components/cell";
export type { ColsProps, ColsSlots } from "./components/cols";
export type {
    CornerProps,
    CornerSlots,
    CornerState,
} from "./components/corner";
export type { FieldProps, FieldSlots } from "./components/field";
export type { HeadProps, HeadSlots, HeadState } from "./components/head";
export type {
    HeaderCellProps,
    HeaderCellSlots,
} from "./components/header-cell";
export type {
    RootEmits,
    RootProps,
    RootSlots,
    RootState,
} from "./components/root";
export type { RowProps, RowSlots, RowState } from "./components/row";
export type { BodyRow, RowsProps, RowsSlots } from "./components/rows";
export type { TableProps, TableSlots, TableState } from "./components/table";
export type { ValueProps, ValueSlots } from "./components/value";
export {
    createPivotTableRef,
    type PivotTableHandle,
    type PivotTableRef,
} from "./composables/create-pivot-table-ref";
export {
    type CellState,
    type UseCellResult,
    useCell,
    type ValueGridCell,
} from "./composables/use-cell";
export {
    type FieldState,
    type UseFieldResult,
    useField,
} from "./composables/use-field";
export {
    type FieldFilterState,
    type UseFieldFilterResult,
    useFieldFilter,
} from "./composables/use-field-filter";
export {
    type GroupToggleState,
    type UseGroupToggleResult,
    useGroupToggle,
} from "./composables/use-group-toggle";
export {
    type HeaderCellState,
    type HeaderGridCell,
    type UseHeaderCellResult,
    useHeaderCell,
} from "./composables/use-header-cell";
export {
    type OrderControlState,
    type UseOrderControlResult,
    useOrderControl,
} from "./composables/use-order-control";
export {
    type UsePivotTableResult,
    usePivotTable,
} from "./composables/use-pivot-table";
export { usePivotTableRef } from "./composables/use-pivot-table-ref";
export {
    type UsePivotTableStateOptions,
    usePivotTableState,
} from "./composables/use-pivot-table-state";
export {
    type UseValueResult,
    useValue,
    type ValueState,
} from "./composables/use-value";
export {
    type UseValueControlsResult,
    useValueControls,
    type ValueControlsState,
} from "./composables/use-value-controls";
export * as PivotTable from "./parts";
export { type TypedPivotTable, typedPivotTable } from "./typed";
export type { PartProps } from "./utils/dom-props";
export type {
    PivotTableComponent,
    PrimitiveProps,
    SlotFunction,
} from "./utils/primitive";
export type {
    AsProp,
    ElementRef,
    RenderSlot,
    RenderSlotProps,
} from "./utils/render";
