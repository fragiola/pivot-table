import type {
    AnyFeature,
    DefaultTypes,
    PivotTableTypes,
} from "@fragiola/pivot-table";
import type { AreaProps, AreaSlots } from "./components/area";
import type { AreasProps, AreasSlots } from "./components/areas";
import type { BodyProps, BodySlots } from "./components/body";
import type { CellProps, CellSlots } from "./components/cell";
import type { ColsProps, ColsSlots } from "./components/cols";
import type { CornerProps, CornerSlots } from "./components/corner";
import type { FieldProps, FieldSlots } from "./components/field";
import type { HeadProps, HeadSlots } from "./components/head";
import type {
    HeaderCellProps,
    HeaderCellSlots,
} from "./components/header-cell";
import type { RootEmits, RootProps, RootSlots } from "./components/root";
import type { RowProps, RowSlots } from "./components/row";
import type { RowsProps, RowsSlots } from "./components/rows";
import type { TableProps, TableSlots } from "./components/table";
import type { ValueProps, ValueSlots } from "./components/value";
import * as parts from "./parts";
import type { PivotTableComponent } from "./utils/primitive";

/**
 * The `PivotTable` primitives typed by the registry `T` (the records, the field names) and by the
 * features `F` of the model the root makes.
 */
export interface TypedPivotTable<
    T extends PivotTableTypes = DefaultTypes,
    F extends readonly AnyFeature[] = [],
> {
    Root: PivotTableComponent<RootProps<T, F>, RootSlots, RootEmits<T>>;
    Areas: PivotTableComponent<AreasProps, AreasSlots>;
    Area: PivotTableComponent<AreaProps, AreaSlots>;
    Field: PivotTableComponent<FieldProps<T>, FieldSlots<T>>;
    Value: PivotTableComponent<ValueProps, ValueSlots<T>>;
    Table: PivotTableComponent<TableProps, TableSlots>;
    Head: PivotTableComponent<HeadProps, HeadSlots>;
    Body: PivotTableComponent<BodyProps, BodySlots>;
    Cols: PivotTableComponent<ColsProps, ColsSlots>;
    Rows: PivotTableComponent<RowsProps, RowsSlots>;
    Row: PivotTableComponent<RowProps, RowSlots>;
    Corner: PivotTableComponent<CornerProps, CornerSlots>;
    HeaderCell: PivotTableComponent<HeaderCellProps, HeaderCellSlots>;
    Cell: PivotTableComponent<CellProps, CellSlots>;
}

/**
 * The `PivotTable` primitives typed by your registry and features: what React writes as type
 * arguments (`<PivotTable.Root<Types>>`), which a Vue template cannot pass. The same components,
 * typed:
 *
 * ```ts
 * type Types = { record: Sale; field: "region" | "year" | "units" };
 * const PivotTable = typedPivotTable<Types>();
 * // <PivotTable.Root :model="model" @update:config="…">: the document typed by Types
 * // <PivotTable.Field field="region">: a field name of Types
 * ```
 */
export function typedPivotTable<
    T extends PivotTableTypes = DefaultTypes,
    F extends readonly AnyFeature[] = [],
>(): TypedPivotTable<T, F> {
    // the same components: their types erase the registry and the features, which this restores
    return parts as unknown as TypedPivotTable<T, F>;
}
