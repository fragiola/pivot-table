// The fields configuration (D2): what the app says about a field the records hold, or about one it
// derives from them. Functions (an order's comparator, a derivation) never enter the document.
import type {
    DefaultTypes,
    FieldName,
    PivotTableTypes,
} from "../document/pivot-table-types";
import type { Scalar } from "../document/scalar";

/** How a field's values are read: coerced at indexing, so every aggregator sees the same values. */
export type Datatype = "string" | "number" | "boolean" | "date";

/** The places a field may take: an axis, or a value's input. */
export type FieldArea = "rows" | "cols" | "values";

/** A field's place in the configuration, as `get("fields")` reports it. */
export type FieldPlace = "rows" | "cols" | "unused";

/** Orders two values of a field: negative, zero or positive. */
export type ValueComparator = (a: Scalar, b: Scalar) => number;

/** What the app says about one field. */
export interface FieldConfig<T extends PivotTableTypes = DefaultTypes> {
    readonly name: FieldName<T>;
    /** inferred from the first values when omitted */
    readonly datatype?: Datatype;
    /** an explicit order (unknown values after it, in natural order), or a comparator */
    readonly order?: readonly Scalar[] | ValueComparator;
    /** computes the field from a record, once per record when the records are indexed */
    readonly derive?: (record: T["record"]) => Scalar;
    /** left out of `get("fields")`, refused in every area */
    readonly hidden?: boolean;
    /** the areas the field may take (every area when omitted) */
    readonly areas?: readonly FieldArea[];
}

/** A field as `get("fields")` lists it. */
export interface FieldInfo<T extends PivotTableTypes = DefaultTypes> {
    readonly name: FieldName<T>;
    readonly datatype: Datatype;
    /** the axis it is on, or `unused` */
    readonly place: FieldPlace;
    readonly areas: readonly FieldArea[];
    readonly derived: boolean;
    /** a filter of the document applies to it */
    readonly filtered: boolean;
}

/** A field's distinct value, as `get("field-values-by")` lists it. */
export interface FieldValue {
    readonly value: Scalar;
    /** how many records hold it, before any filter */
    readonly count: number;
    /** the field's filter keeps it */
    readonly included: boolean;
}

/** The records a model reads: objects, or arrays whose first row is the header. */
export type RecordsInput<T extends PivotTableTypes = DefaultTypes> =
    | readonly T["record"][]
    | readonly (readonly unknown[])[];
