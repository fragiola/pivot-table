// The root's aggregators (D5), the model's `aggregators` default. The statistics (median,
// quantile, variance, deviation) are on `@fragiola/pivot-table/aggregators/stats`.
import { count, countUnique, listUnique } from "./counts";
import type { Aggregator } from "./define-aggregator";
import { first, last, max, min } from "./extremes";
import {
    average,
    fractionOfColumn,
    fractionOfRow,
    fractionOfTotal,
    sum,
    sumOverSum,
} from "./sums";

/** Every aggregator of the root, the model's default. */
export const builtInAggregators: readonly Aggregator[] = Object.freeze([
    count,
    countUnique,
    listUnique,
    sum,
    average,
    min,
    max,
    first,
    last,
    sumOverSum,
    fractionOfTotal,
    fractionOfRow,
    fractionOfColumn,
] as Aggregator[]);
