// Stage 3 of the computation, the aggregation (D4), once per value and grouping: one accumulator
// per (row node, column node) that holds records, subtotals and totals included, each fed from
// the records directly (a subtotal is the aggregation of its records, never of its children's
// values). A cell's value is read lazily, once, and kept with its accumulator.
import type {
    Aggregator,
    AggregatorContext,
} from "../aggregators/define-aggregator";
import type { Value } from "../document/pivot-table-types";
import type { Scalar } from "../document/scalar";
import { fieldColumn, type RecordIndex } from "../fields/index-records";
import type { Trie } from "./build-trie";
import type { Cell } from "./compute-types";
import { WORK } from "./work";

/** One cell's accumulator, its record count and, once read, its cell. */
interface Slot {
    acc: unknown;
    count: number;
    cell?: Cell;
}

/** A value's accumulators over a grouping. */
export interface ValueCells {
    readonly value: Value;
    /** the cell where no record falls */
    readonly empty: Cell;
    /** reads the cell of a row node and a column node (an empty one when no record falls there) */
    cellAt(row: number, col: number): Cell;
}

/** Aggregates one value over the kept records of a row trie and a column trie. */
export function aggregateValue(
    index: RecordIndex,
    kept: Int32Array,
    rows: Trie,
    cols: Trie,
    value: Value,
    aggregator: Aggregator,
): ValueCells {
    WORK.aggregate++;
    const options = value.options ?? {};
    const [a, b] = value.fields.map((name) => fieldColumn(index, name));
    const width = cols.parent.length;
    const slots = new Map<number, Slot>();
    const { parent: rowParent } = rows;
    const { parent: colParent } = cols;
    for (let j = 0; j < kept.length; j++) {
        const record = kept[j] as number;
        const x: Scalar = a
            ? (a.values[a.codes[record] as number] as Scalar)
            : null;
        const y: Scalar = b
            ? (b.values[b.codes[record] as number] as Scalar)
            : null;
        for (
            let r = rows.leafOf[j] as number;
            r >= 0;
            r = rowParent[r] as number
        ) {
            for (
                let c = cols.leafOf[j] as number;
                c >= 0;
                c = colParent[c] as number
            ) {
                const key = r * width + c;
                let slot = slots.get(key);
                if (!slot) {
                    slot = { acc: aggregator.init(options), count: 0 };
                    slots.set(key, slot);
                }
                slot.acc = aggregator.push(slot.acc, x, y);
                slot.count++;
                WORK.pushes++;
            }
        }
    }
    const empty: Cell = Object.freeze({
        value: null,
        kind: aggregator.kind,
        count: 0,
    });
    const accOf = (r: number, c: number) => slots.get(r * width + c)?.acc;
    return Object.freeze({
        value,
        empty,
        cellAt(row: number, col: number): Cell {
            const slot = slots.get(row * width + col);
            if (!slot) return empty;
            if (!slot.cell) {
                const context: AggregatorContext<unknown> = {
                    options,
                    rowTotal: accOf(row, 0),
                    colTotal: accOf(0, col),
                    grandTotal: accOf(0, 0),
                };
                const result = aggregator.value(slot.acc, context);
                slot.cell = Object.freeze({
                    value:
                        typeof result === "number" && !Number.isFinite(result)
                            ? null
                            : result,
                    kind: aggregator.kind,
                    count: slot.count,
                });
            }
            return slot.cell;
        },
    });
}
