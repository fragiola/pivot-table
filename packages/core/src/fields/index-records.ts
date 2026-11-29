// Stage 1 of the computation, the index (D4), once per record set: per field, a dictionary of its
// distinct values (code → value, value → code, records per code) and a column of codes (record →
// code). Derived fields are computed here, once per record; values are read with the field's
// datatype when the app gives one (the datatype is inferred from the first values otherwise, and
// the values kept as they are), so every later stage works on integers.

import { weakSlot } from "../compute/memo";
import { WORK } from "../compute/work";
import type { Scalar } from "../document/scalar";
import type { Datatype, FieldConfig } from "./field-types";
import { naturalCompare } from "./natural-compare";
import type { RecordObject } from "./normalize-records";

/** One field's dictionary and column of codes. */
export interface FieldColumn {
    readonly name: string;
    readonly datatype: Datatype;
    readonly derived: boolean;
    /** code → value */
    readonly values: readonly Scalar[];
    /** value → code */
    readonly codeOf: ReadonlyMap<Scalar, number>;
    /** record → code */
    readonly codes: Int32Array;
    /** code → how many records hold it */
    readonly counts: readonly number[];
}

/** The indexed records: every field's column, the configured fields first. */
export interface RecordIndex {
    readonly records: readonly RecordObject[];
    readonly fields: ReadonlyMap<string, FieldColumn>;
}

/** How many non-missing values a field's datatype is inferred from. */
const SAMPLE = 16;

const typeName = (raw: unknown): string =>
    raw instanceof Date ? "date" : typeof raw;

/** The datatype a field's first values say: one type for all of them, else `string`. */
function inferDatatype(raws: readonly unknown[]): Datatype {
    let found: string | undefined;
    let seen = 0;
    for (const raw of raws) {
        if (raw === null || raw === undefined) continue;
        const type = typeName(raw);
        if (found !== undefined && type !== found) return "string";
        found = type;
        if (++seen === SAMPLE) break;
    }
    return found === "number" || found === "boolean" || found === "date"
        ? found
        : "string";
}

/** A finite number, else `null`. */
const finite = (n: number): Scalar => (Number.isFinite(n) ? n : null);

/**
 * A record's raw value as a scalar (the missing bucket for nothing): coerced to the datatype the
 * app gave, else kept as it is (a date as its time, a non-finite number missing).
 */
export function scalarOf(raw: unknown, datatype?: Datatype): Scalar {
    if (raw === null || raw === undefined) return null;
    if (raw instanceof Date) {
        return datatype === "string"
            ? Number.isNaN(raw.getTime())
                ? null
                : raw.toISOString()
            : finite(raw.getTime());
    }
    if (typeof raw === "number") {
        return datatype === "string" ? String(raw) : finite(raw);
    }
    if (typeof raw === "boolean") {
        return datatype === "string" ? String(raw) : raw;
    }
    if (typeof raw !== "string") return String(raw);
    if (datatype === "number" && raw.trim() !== "") {
        const n = Number(raw);
        return Number.isFinite(n) ? n : raw;
    }
    if (datatype === "date") {
        const time = Date.parse(raw);
        return Number.isNaN(time) ? raw : time;
    }
    if (datatype === "boolean" && (raw === "true" || raw === "false")) {
        return raw === "true";
    }
    return raw;
}

/** One field's column over the records. */
function columnOf(
    name: string,
    raws: readonly unknown[],
    config: FieldConfig | undefined,
): FieldColumn {
    const given = config?.datatype;
    const datatype = given ?? inferDatatype(raws);
    const values: Scalar[] = [];
    const counts: number[] = [];
    const codeOf = new Map<Scalar, number>();
    const codes = new Int32Array(raws.length);
    for (const [i, raw] of raws.entries()) {
        const value = scalarOf(raw, given);
        let code = codeOf.get(value);
        if (code === undefined) {
            code = values.length;
            codeOf.set(value, code);
            values.push(value);
            counts.push(0);
        }
        codes[i] = code;
        counts[code] = (counts[code] as number) + 1;
    }
    return Object.freeze({
        name,
        datatype,
        derived: config?.derive !== undefined,
        values,
        codeOf,
        codes,
        counts,
    });
}

/** Indexes the records: the configured fields (derived ones computed), then the records' own keys. */
export function indexRecords(
    records: readonly RecordObject[],
    configs: readonly FieldConfig[],
): RecordIndex {
    WORK.index++;
    const names = new Set(configs.map((config) => config.name));
    for (const record of records) {
        for (const key in record) names.add(key);
    }
    const byName = new Map(configs.map((config) => [config.name, config]));
    const fields = new Map<string, FieldColumn>();
    for (const name of names) {
        const config = byName.get(name);
        const derive = config?.derive;
        const raws = records.map(
            derive ? (record) => derive(record) : (record) => record[name],
        );
        fields.set(name, columnOf(name, raws, config));
    }
    return Object.freeze({ records, fields });
}

/** The column of a field no record holds: every record in the missing bucket. */
const missingColumns = new WeakMap<RecordIndex, Map<string, FieldColumn>>();

/** A field's column, an all-missing one for a field the index does not know. */
export function fieldColumn(index: RecordIndex, name: string): FieldColumn {
    const known = index.fields.get(name);
    if (known) return known;
    const missing = weakSlot(
        missingColumns,
        index,
        () => new Map<string, FieldColumn>(),
    );
    let column = missing.get(name);
    if (!column) {
        column = columnOf(name, new Array(index.records.length), undefined);
        missing.set(name, column);
    }
    return column;
}

/** Each code's rank in a field's order: its explicit order, its comparator, else natural. */
const ranks = new WeakMap<FieldColumn, Int32Array>();

/** A field's codes ranked by its order, once per column. */
export function rankOf(
    column: FieldColumn,
    config: FieldConfig | undefined,
): Int32Array {
    let rank = ranks.get(column);
    if (rank) return rank;
    const order = config?.order;
    let compare: (a: Scalar, b: Scalar) => number = naturalCompare;
    if (typeof order === "function") compare = order;
    else if (order) {
        const listed = new Map(order.map((value, i) => [value, i]));
        compare = (a, b) => {
            const x = listed.get(a);
            const y = listed.get(b);
            if (x !== undefined || y !== undefined) {
                return (x ?? Infinity) - (y ?? Infinity) || 0;
            }
            return naturalCompare(a, b);
        };
    }
    const { values } = column;
    const sorted = values
        .map((_, code) => code)
        .sort((a, b) => compare(values[a] as Scalar, values[b] as Scalar));
    rank = new Int32Array(values.length);
    for (const [i, code] of sorted.entries()) rank[code] = i;
    ranks.set(column, rank);
    return rank;
}
