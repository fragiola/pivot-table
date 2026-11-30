// The whole core, so that a React app installs and imports one package. A local export would
// silently shadow a core name of the same spelling: tests/index.test.ts fails on one.
export * from "@fragiola/pivot-table";
export type { AreaProps, AreaState } from "./components/area";
export type { AreasProps, AreasState } from "./components/areas";
export type { BodyProps, BodyState } from "./components/body";
export type { CellProps } from "./components/cell";
export type { ColsProps } from "./components/cols";
export type { CornerProps, CornerState } from "./components/corner";
export type { FieldProps } from "./components/field";
export type { HeadProps, HeadState } from "./components/head";
export type { HeaderCellProps } from "./components/header-cell";
export type { RootProps, RootState } from "./components/root";
export type { RowProps, RowState } from "./components/row";
export type { BodyRow, RowsProps } from "./components/rows";
export type { TableProps, TableState } from "./components/table";
export type { ValueProps } from "./components/value";
export {
    createPivotTableRef,
    type PivotTableHandle,
    type PivotTableRef,
} from "./hooks/create-pivot-table-ref";
export {
    type CellState,
    type UseCellResult,
    useCell,
    type ValueGridCell,
} from "./hooks/use-cell";
export {
    type FieldState,
    type UseFieldResult,
    useField,
} from "./hooks/use-field";
export {
    type FieldFilterState,
    type UseFieldFilterResult,
    useFieldFilter,
} from "./hooks/use-field-filter";
export {
    type GroupToggleState,
    type UseGroupToggleResult,
    useGroupToggle,
} from "./hooks/use-group-toggle";
export {
    type HeaderCellState,
    type HeaderGridCell,
    type UseHeaderCellResult,
    useHeaderCell,
} from "./hooks/use-header-cell";
export {
    type OrderControlState,
    type UseOrderControlResult,
    useOrderControl,
} from "./hooks/use-order-control";
export {
    type UsePivotTableResult,
    usePivotTable,
} from "./hooks/use-pivot-table";
export { usePivotTableRef } from "./hooks/use-pivot-table-ref";
export {
    type UsePivotTableStateOptions,
    usePivotTableState,
} from "./hooks/use-pivot-table-state";
export {
    type UseValueResult,
    useValue,
    type ValueState,
} from "./hooks/use-value";
export {
    type UseValueControlsResult,
    useValueControls,
    type ValueControlsState,
} from "./hooks/use-value-controls";
export * as PivotTable from "./parts";
export type { PartProps } from "./utils/dom-props";
export type {
    CellPrimitiveProps,
    DivPrimitiveProps,
    PrimitiveProps,
    RenderedProps,
    RenderProp,
    RowPrimitiveProps,
    SectionPrimitiveProps,
    TablePrimitiveProps,
} from "./utils/use-render";
