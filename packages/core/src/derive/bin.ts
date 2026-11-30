// `bin(field, width)` (D11): a number field grouped into bins of a fixed width. A bin is its lower
// bound (a number, so the natural order sorts the bins numerically); its label ("10–20") is the
// app's (D9). A negative value falls in the bin below it (-3 by 10 is -10).
import type { Scalar } from "../document/scalar";
import { fieldValue } from "./field-value";

/** A number, or a string that is one; else `undefined` (the record falls in the missing bucket). */
function numberIn(value: unknown): number | undefined {
    const number =
        typeof value === "string" && value.trim() !== ""
            ? Number(value)
            : value;
    return typeof number === "number" && Number.isFinite(number)
        ? number
        : undefined;
}

/** The decimals a number is written with (`0.25` → 2, `1e-7` → 7, `10` → 0). */
function decimalsOf(number: number): number {
    const [mantissa = "", exponent = "0"] = String(number).split("e");
    const fraction = mantissa.split(".")[1]?.length ?? 0;
    return Math.max(0, fraction - Number(exponent));
}

/**
 * A `derive` function for the fields config: the lower bound of the bin of `width` that holds the
 * record's `field`, `null` when it holds no number. Throws a `RangeError` when `width` is not a
 * positive finite number (a configuration error, found when the config is written). A bound is
 * rounded to the width's decimals, so `0.1` gives `0.3`, never `0.30000000000000004`.
 */
export function bin(field: string, width: number): (record: object) => Scalar {
    if (!(Number.isFinite(width) && width > 0)) {
        throw new RangeError(
            `bin("${field}", ${width}): the width must be a positive finite number`,
        );
    }
    const decimals = Math.min(100, decimalsOf(width));
    return (record) => {
        const number = numberIn(fieldValue(record, field));
        if (number === undefined) return null;
        const ratio = number / width;
        // a ratio a hair under a whole number is that number (0.3 / 0.1 is 2.9999999999999996)
        const whole = Math.round(ratio);
        const bins =
            Math.abs(ratio - whole) < 1e-9 * Math.max(1, Math.abs(ratio))
                ? whole
                : Math.floor(ratio);
        return Number((bins * width).toFixed(decimals)) || 0;
    };
}
