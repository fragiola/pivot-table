// The sums (D5): a sum, an average, a sum over a sum, and a sum (or a count) as a fraction of the
// grand total, of its row or of its column. A non-number is skipped; a cell with no number is
// `null`, and so is a division by zero.
import type { AggregatorOptions } from "../document/pivot-table-types";
import type { Scalar } from "../document/scalar";
import {
    type Aggregator,
    defineAggregator,
    numberOf,
    ratio,
} from "./define-aggregator";

/** A running sum and how many numbers it holds. */
interface Sum {
    sum: number;
    n: number;
}

const newSum = (): Sum => ({ sum: 0, n: 0 });

function add<A extends Sum>(acc: A, value: Scalar): A {
    const number = numberOf(value);
    if (number !== undefined) {
        acc.sum += number;
        acc.n++;
    }
    return acc;
}

/** The sum, `null` when there is no number. */
const total = (acc: Sum) => (acc.n === 0 ? null : acc.sum);

/** The sum of a field's numbers. */
export const sum = defineAggregator({
    id: "sum",
    inputs: 1,
    kind: "number",
    init: newSum,
    push: add,
    value: total,
});

/** The average of a field's numbers. */
export const average = defineAggregator({
    id: "average",
    inputs: 1,
    kind: "number",
    init: newSum,
    push: add,
    value: (acc) => ratio(total(acc), acc.n),
});

/** The sum of the first field over the sum of the second. */
export const sumOverSum = defineAggregator({
    id: "sumOverSum",
    inputs: 2,
    kind: "ratio",
    init: () => ({ a: newSum(), b: newSum() }),
    push(acc, a, b) {
        add(acc.a, a);
        add(acc.b, b);
        return acc;
    },
    value: (acc) => ratio(total(acc.a), total(acc.b)),
});

/** A fraction's accumulator: the sum of the field, and how many records hold a value of it. */
interface Part extends Sum {
    over: "sum" | "count";
    records: number;
}

/** What a fraction divides: the sum (the default, `{ over: "sum" }`) or the count of values. */
const partOf = (acc: Part) => (acc.over === "count" ? acc.records : total(acc));

/** A fraction of the sum (or the count, `{ over: "count" }`) of a field over a total. */
const fraction = (
    id: string,
    denominator: (context: {
        rowTotal: Part;
        colTotal: Part;
        grandTotal: Part;
    }) => Part,
): Aggregator<Part> =>
    defineAggregator({
        id,
        inputs: 1,
        kind: "ratio",
        init: (options: AggregatorOptions) => ({
            ...newSum(),
            over: options.over === "count" ? "count" : "sum",
            records: 0,
        }),
        push(acc, value) {
            if (value !== null) acc.records++;
            return add(acc, value);
        },
        value: (acc, context) =>
            ratio(partOf(acc), partOf(denominator(context))),
    });

/** The cell's part of the grand total. */
export const fractionOfTotal = fraction(
    "fractionOfTotal",
    (context) => context.grandTotal,
);

/** The cell's part of its row's total. */
export const fractionOfRow = fraction(
    "fractionOfRow",
    (context) => context.rowTotal,
);

/** The cell's part of its column's total. */
export const fractionOfColumn = fraction(
    "fractionOfColumn",
    (context) => context.colTotal,
);
