// Aggregators are pure specs (D5): a plain object of functions, no class. An accumulator is made
// per (row group, column group) by `init`, fed every record of the cell by `push`, and read by
// `value`, lazily, once per cell (a quantile sorts once, when read). `value` is given the row's,
// the column's and the grand total's accumulators, so a fraction reads its denominator.
import type { AggregatorOptions } from "../document/pivot-table-types";
import type { Scalar } from "../document/scalar";

/** What an aggregator's value is, for the app to format (D9): never text of the package's. */
export type AggregatorKind = "count" | "number" | "ratio" | "text" | "scalar";

/** A cell's value: a number, a scalar, a list (`listUnique`), or `null` (nothing to show). */
export type CellValue = Scalar | readonly Scalar[];

/** What `value` reads beside the cell's own accumulator. */
export interface AggregatorContext<A> {
    readonly options: AggregatorOptions;
    /** the accumulator of the cell's row over every column */
    readonly rowTotal: A;
    /** the accumulator of the cell's column over every row */
    readonly colTotal: A;
    /** the accumulator of every record */
    readonly grandTotal: A;
}

/** An aggregator: its id, how many input fields it reads, its value's kind and its three steps. */
export interface Aggregator<A = unknown> {
    readonly id: string;
    readonly inputs: 0 | 1 | 2;
    readonly kind: AggregatorKind;
    /** a new, empty accumulator */
    init(options: AggregatorOptions): A;
    /** the accumulator with one more record (its input fields' values, `null` when missing) */
    push(acc: A, a: Scalar, b: Scalar): A;
    /** the cell's value; `null` when there is nothing to show (never `NaN` or `Infinity`) */
    value(acc: A, context: AggregatorContext<A>): CellValue;
}

/** Declares an aggregator (frozen); its accumulator's type is inferred from `init`. */
export const defineAggregator = <A>(spec: Aggregator<A>): Aggregator<A> =>
    Object.freeze({ ...spec });

/** A number, when the value is one (a non-number is skipped). */
export const numberOf = (value: Scalar): number | undefined =>
    typeof value === "number" && Number.isFinite(value) ? value : undefined;

/** `a / b`, `null` when `b` is zero or either is missing. */
export const ratio = (a: number | null, b: number | null): number | null =>
    a === null || b === null || b === 0 ? null : a / b;
