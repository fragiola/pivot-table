// `@fragiola/pivot-table/aggregators/stats` (D5): the statistics aggregators, kept off the root.
// Pass them to the model beside the root's: `aggregators: [...builtInAggregators, ...statsAggregators]`.
import type { Aggregator } from "../define-aggregator";
import { median, quantile } from "./quantile";
import { stdev, variance } from "./variance";

export { median, quantile } from "./quantile";
export { stdev, variance } from "./variance";

/** Every aggregator of this entry. */
export const statsAggregators: readonly Aggregator[] = Object.freeze([
    median,
    quantile,
    variance,
    stdev,
] as Aggregator[]);
