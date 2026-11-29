// The counting aggregators (D5): records, distinct values and the list of distinct values. Distinct
// values are kept in a `Set`, so a count is linear in the records, never quadratic.
import type { Scalar } from "../document/scalar";
import { naturalCompare } from "../fields/natural-compare";
import { defineAggregator } from "./define-aggregator";

/** How many records the cell holds. */
export const count = defineAggregator({
    id: "count",
    inputs: 0,
    kind: "count",
    init: () => 0,
    push: (n) => n + 1,
    value: (n) => n,
});

/** The distinct values of a field (missing values left out). */
const distinct = {
    inputs: 1,
    init: () => new Set<Scalar>(),
    push(set: Set<Scalar>, value: Scalar) {
        if (value !== null) set.add(value);
        return set;
    },
} as const;

/** How many distinct values of a field the cell holds (missing values left out). */
export const countUnique = defineAggregator({
    id: "countUnique",
    kind: "count",
    ...distinct,
    value: (set) => set.size,
});

/** The distinct values of a field, in natural order (missing values left out); the app joins them. */
export const listUnique = defineAggregator({
    id: "listUnique",
    kind: "text",
    ...distinct,
    value: (set) => Object.freeze([...set].sort(naturalCompare)),
});
