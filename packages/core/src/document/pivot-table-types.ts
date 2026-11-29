// The pivot table document (D1): the pivot configuration, never the data. The records and the
// fields configuration are a source given to the model beside it (D2). Types cost no bytes.
import type { JsonValue } from "../schema/json-schema";
import type { Scalar } from "./scalar";

/** The app's registry (D2): the shape of a record and the names of its fields. */
export interface PivotTableTypes {
    /** one record of the data */
    readonly record: object;
    /** a field's name: a record's key, or a derived field's */
    readonly field: string;
}

/** The registry a model without one uses. */
export interface DefaultTypes extends PivotTableTypes {
    readonly record: object;
    readonly field: string;
}

/** A field's name, typed by the registry. */
export type FieldName<T extends PivotTableTypes = DefaultTypes> = T["field"];

/** The two axes of the table. */
export type Axis = "rows" | "cols";

/** A sort direction. */
export type Direction = "asc" | "desc";

/** How an axis orders the children of each group: by key, or by a value's totals. */
export type Order =
    | { readonly by: "key"; readonly direction: Direction }
    | {
          readonly by: "value";
          readonly valueId: string;
          readonly direction: Direction;
      };

/** A group on an axis: the values of the axis' fields from its root (`["Europe", "Lisbon"]`). */
export type KeyPath = readonly Scalar[];

/** A field's value filter: the values left out, or the only values kept. */
export type Filter =
    | { readonly exclude: readonly Scalar[] }
    | { readonly include: readonly Scalar[] };

/** An aggregator's options, as JSON (`{ q: 0.9 }`, `{ population: true }`). */
export type AggregatorOptions = { readonly [name: string]: JsonValue };

/** A value shown in the table: an aggregator over 0, 1 or 2 input fields. */
export interface Value<T extends PivotTableTypes = DefaultTypes> {
    readonly id: string;
    /** an aggregator's id (`sum`, `countUnique`, an app's own) */
    readonly aggregator: string;
    readonly fields: readonly FieldName<T>[];
    readonly options?: AggregatorOptions;
}

/** Which totals the table shows: the grand total row and column, and every group's subtotal. */
export interface Totals {
    readonly rows: boolean;
    readonly cols: boolean;
    readonly subtotals: boolean;
}

/** How the row headers are laid out: one tree column (a treegrid), or one column per field. */
export type RowLayout = "compact" | "tabular";

/** The pivot table document, every field filled (what the model holds and writes back). */
export interface PivotTableDocument<T extends PivotTableTypes = DefaultTypes> {
    readonly version: 1;
    readonly rows: readonly FieldName<T>[];
    readonly cols: readonly FieldName<T>[];
    readonly values: readonly Value<T>[];
    /** the axis the values are laid along when there are several */
    readonly valuesAxis: Axis;
    readonly filters: { readonly [field: string]: Filter };
    readonly order: { readonly rows: Order; readonly cols: Order };
    readonly collapsed: {
        readonly rows: readonly KeyPath[];
        readonly cols: readonly KeyPath[];
    };
    readonly totals: Totals;
    readonly rowLayout: RowLayout;
}

/** A value as a document gives it: its id generated at load when missing. */
export interface ValueJson<T extends PivotTableTypes = DefaultTypes> {
    id?: string;
    aggregator: string;
    fields?: FieldName<T>[];
    options?: { [name: string]: JsonValue };
}

/** The document as JSON gives it: every field but `version` optional, defaults filled at load. */
export interface PivotTableDocumentJson<
    T extends PivotTableTypes = DefaultTypes,
> {
    version: 1;
    rows?: FieldName<T>[];
    cols?: FieldName<T>[];
    values?: ValueJson<T>[];
    valuesAxis?: Axis;
    filters?: {
        [field: string]: { exclude: Scalar[] } | { include: Scalar[] };
    };
    order?: {
        rows?:
            | { by: "key"; direction: Direction }
            | { by: "value"; valueId: string; direction: Direction };
        cols?:
            | { by: "key"; direction: Direction }
            | { by: "value"; valueId: string; direction: Direction };
    };
    collapsed?: { rows?: Scalar[][]; cols?: Scalar[][] };
    totals?: { rows?: boolean; cols?: boolean; subtotals?: boolean };
    rowLayout?: RowLayout;
}
