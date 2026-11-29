// The quantiles of `/aggregators/stats` (D5): a cell keeps its numbers and sorts them once, when its
// value is first read (values are read lazily and kept per cell), with linear interpolation between
// the two closest ranks, so an even count's median is the mean of the middle two.
import type { AggregatorOptions } from "../../document/pivot-table-types";
import type { Scalar } from "../../document/scalar";
import { defineAggregator, numberOf } from "../define-aggregator";

/** A cell's numbers, as pushed. */
const numbers = {
    inputs: 1,
    kind: "number",
    init: (): number[] => [],
    push(acc: number[], value: Scalar) {
        const number = numberOf(value);
        if (number !== undefined) acc.push(number);
        return acc;
    },
} as const;

/** The `q` quantile (0 to 1) of numbers, `null` when there is none. */
function quantileOf(values: number[], q: number): number | null {
    if (values.length === 0) return null;
    const sorted = values.slice().sort((a, b) => a - b);
    const at = (sorted.length - 1) * Math.min(1, Math.max(0, q));
    const below = Math.floor(at);
    const low = sorted[below] as number;
    const high = sorted[Math.ceil(at)] as number;
    return low + (high - low) * (at - below);
}

/** `options.q` when it is a number, else the median. */
const qOf = (options: AggregatorOptions) =>
    typeof options.q === "number" ? options.q : 0.5;

/** The median of a field's numbers. */
export const median = defineAggregator({
    id: "median",
    ...numbers,
    value: (acc) => quantileOf(acc, 0.5),
});

/** A quantile of a field's numbers: `{ q: 0.9 }` (0 to 1, the median by default). */
export const quantile = defineAggregator({
    id: "quantile",
    ...numbers,
    value: (acc, context) => quantileOf(acc, qOf(context.options)),
});
