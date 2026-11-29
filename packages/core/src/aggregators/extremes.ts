// The extremes (D5): the smallest and largest number of a field, and its first and last value in
// record order (missing values skipped), so a subtotal's first is the first of its records.
import type { Scalar } from "../document/scalar";
import { defineAggregator, numberOf } from "./define-aggregator";

/** The extreme number kept by `better`, `null` while none. */
const extreme = (id: string, better: (a: number, b: number) => boolean) =>
    defineAggregator<number | null>({
        id,
        inputs: 1,
        kind: "number",
        init: () => null,
        push(acc, value) {
            const number = numberOf(value);
            return number !== undefined && (acc === null || better(number, acc))
                ? number
                : acc;
        },
        value: (acc) => acc,
    });

/** The smallest number of a field. */
export const min = extreme("min", (a, b) => a < b);

/** The largest number of a field. */
export const max = extreme("max", (a, b) => a > b);

/** The first value of a field in record order. */
export const first = defineAggregator<Scalar>({
    id: "first",
    inputs: 1,
    kind: "scalar",
    init: () => null,
    push: (acc, value) => (acc === null ? value : acc),
    value: (acc) => acc,
});

/** The last value of a field in record order. */
export const last = defineAggregator<Scalar>({
    id: "last",
    inputs: 1,
    kind: "scalar",
    init: () => null,
    push: (acc, value) => (value === null ? acc : value),
    value: (acc) => acc,
});
