// The commands' names, payloads and results (D3), typed by the app's registry. Types cost no bytes:
// the reducers and the schemas are the code.
import type {
    Axis,
    DefaultTypes,
    Direction,
    FieldName,
    PivotTableDocumentJson,
    PivotTableTypes,
    RowLayout,
} from "../document/pivot-table-types";
import type { Scalar } from "../document/scalar";
import type { RecordsInput } from "../fields/field-types";
import type { JsonValue, ValidationIssue } from "../schema/json-schema";

/** Where `field.move` puts a field: an axis at an index (the end by default), or out of both. */
export interface FieldPlacement {
    readonly area: "rows" | "cols" | "unused";
    readonly index?: number;
}

/** One command of a batch, or a command as untrusted JSON gives it (`dispatch`). */
export interface CommandEnvelope {
    readonly command: string;
    readonly payload?: JsonValue;
}

/** An order as a payload gives it. */
type OrderPayload =
    | { by: "key"; direction: Direction }
    | { by: "value"; valueId: string; direction: Direction };

/** Every command: its payload and its result. */
export interface CommandMap<T extends PivotTableTypes = DefaultTypes> {
    "field.move": {
        payload: { field: FieldName<T>; to: FieldPlacement };
        result: { field: FieldName<T> };
    };
    "value.add": {
        payload: {
            aggregator: string;
            fields: FieldName<T>[];
            index?: number;
            id?: string;
            options?: { [name: string]: JsonValue };
        };
        result: { valueId: string };
    };
    "value.remove": {
        payload: { valueId: string };
        result: { valueId: string };
    };
    "value.set-aggregator": {
        payload: {
            valueId: string;
            aggregator: string;
            options?: { [name: string]: JsonValue };
        };
        result: { valueId: string };
    };
    "value.set-fields": {
        payload: { valueId: string; fields: FieldName<T>[] };
        result: { valueId: string };
    };
    "value.move": {
        payload: { valueId: string; index: number };
        result: { valueId: string };
    };
    "values.set-axis": { payload: { axis: Axis }; result: { axis: Axis } };
    "filter.set": {
        payload:
            | { field: FieldName<T>; exclude: Scalar[] }
            | { field: FieldName<T>; include: Scalar[] };
        result: { field: FieldName<T> };
    };
    "filter.toggle-value": {
        payload: { field: FieldName<T>; value: Scalar };
        result: { field: FieldName<T> };
    };
    "filter.only": {
        payload: { field: FieldName<T>; value: Scalar };
        result: { field: FieldName<T> };
    };
    "filter.clear": {
        payload: { field?: FieldName<T> };
        result: { fields: FieldName<T>[] };
    };
    "order.set": {
        payload: { axis: Axis; order: OrderPayload };
        result: { axis: Axis };
    };
    "group.toggle": {
        payload: { axis: Axis; key: Scalar[] };
        result: { collapsed: boolean };
    };
    "group.set-collapsed": {
        payload: { axis: Axis; key: Scalar[]; collapsed: boolean };
        result: { collapsed: boolean };
    };
    "groups.collapse-all": {
        payload: { axis: Axis; level?: number };
        result: { count: number };
    };
    "groups.expand-all": { payload: { axis: Axis }; result: { count: number } };
    "totals.set": {
        payload: { rows?: boolean; cols?: boolean; subtotals?: boolean };
        result: { rows: boolean; cols: boolean; subtotals: boolean };
    };
    "layout.set": {
        payload: { rowLayout: RowLayout };
        result: { rowLayout: RowLayout };
    };
    "records.set": {
        payload: { records: RecordsInput<T> };
        result: { count: number };
    };
    "document.set": {
        payload: { document: PivotTableDocumentJson<T> };
        result: { valueIds: string[] };
    };
    batch: {
        payload: { commands: CommandEnvelope[] };
        result: { results: JsonValue[] };
    };
}

/** A command's name. */
export type CommandName = keyof CommandMap;

/** A command's payload. */
export type PayloadOf<
    C extends CommandName,
    T extends PivotTableTypes = DefaultTypes,
> = CommandMap<T>[C]["payload"];

/** A command's result value. */
export type ResultOf<
    C extends CommandName,
    T extends PivotTableTypes = DefaultTypes,
> = CommandMap<T>[C]["result"];

/** Why a command did not run. */
export type CommandErrorCode =
    | "not_found"
    | "refused"
    | "vetoed"
    | "invalid_payload"
    | "middleware_error";

/** A command's failure: its code, a message and where (a JSON path), with the payload's issues. */
export interface CommandError {
    readonly code: CommandErrorCode;
    readonly message: string;
    readonly path?: string;
    readonly issues?: readonly ValidationIssue[];
}

/** What `run` and `check` return. */
export type CommandResult<V = unknown> =
    | { readonly ok: true; readonly value: V }
    | { readonly ok: false; readonly error: CommandError };
