// Stage 2a of the computation (D4): the records the filters keep, one pass over the codes. A
// filter's values become a mask over its field's codes, so each record costs one lookup per
// filtered field.
import type { Filter } from "../document/pivot-table-types";
import { fieldColumn, type RecordIndex } from "../fields/index-records";
import { WORK } from "./work";

/** Whether a filter keeps each code of its field. */
export function maskOf(
    index: RecordIndex,
    field: string,
    filter: Filter,
): Uint8Array {
    const column = fieldColumn(index, field);
    const include = "include" in filter;
    const mask = new Uint8Array(column.values.length).fill(include ? 0 : 1);
    for (const value of include ? filter.include : filter.exclude) {
        const code = column.codeOf.get(value);
        if (code !== undefined) mask[code] = include ? 1 : 0;
    }
    return mask;
}

/** The indexes of the records every filter keeps, in record order. */
export function filterRecords(
    index: RecordIndex,
    filters: { readonly [field: string]: Filter },
): Int32Array {
    WORK.filter++;
    const tests = Object.entries(filters).map(
        ([field, filter]) =>
            [
                fieldColumn(index, field).codes,
                maskOf(index, field, filter),
            ] as const,
    );
    const n = index.records.length;
    const kept = new Int32Array(n);
    let size = 0;
    for (let i = 0; i < n; i++) {
        if (tests.every(([codes, mask]) => mask[codes[i] as number] === 1)) {
            kept[size++] = i;
        }
    }
    return kept.subarray(0, size);
}
