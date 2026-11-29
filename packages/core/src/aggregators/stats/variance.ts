// The spread of `/aggregators/stats` (D5): the variance and the standard deviation, of a sample (the
// default, over n - 1) or of a population (`{ population: true }`, over n), computed in one pass
// (Welford's update), so no cell keeps its numbers.
import type { AggregatorOptions } from "../../document/pivot-table-types";
import type { Scalar } from "../../document/scalar";
import { defineAggregator, numberOf } from "../define-aggregator";

/** A running count, mean and sum of squared differences. */
interface Moments {
    n: number;
    mean: number;
    m2: number;
    population: boolean;
}

const moments = {
    inputs: 1,
    kind: "number",
    init: (options: AggregatorOptions): Moments => ({
        n: 0,
        mean: 0,
        m2: 0,
        population: options.population === true,
    }),
    push(acc: Moments, value: Scalar) {
        const x = numberOf(value);
        if (x !== undefined) {
            acc.n++;
            const delta = x - acc.mean;
            acc.mean += delta / acc.n;
            acc.m2 += delta * (x - acc.mean);
        }
        return acc;
    },
} as const;

/** The variance, `null` without enough numbers (one for a population, two for a sample). */
function varianceOf(acc: Moments): number | null {
    const over = acc.population ? acc.n : acc.n - 1;
    return over <= 0 ? null : acc.m2 / over;
}

/** The variance of a field's numbers. */
export const variance = defineAggregator({
    id: "variance",
    ...moments,
    value: varianceOf,
});

/** The standard deviation of a field's numbers. */
export const stdev = defineAggregator({
    id: "stdev",
    ...moments,
    value(acc) {
        const v = varianceOf(acc);
        return v === null ? null : Math.sqrt(v);
    },
});
