// The natural order of a field's values (D4): numbers first (by value), then strings (digit runs
// compared as numbers, case folded first, so "item 9" comes before "item 10"), then booleans
// (`false` first), and the missing bucket (`null`) last. Written fresh from the behaviour the
// reference's tests describe (mixed numbers and strings).
import type { Scalar } from "../document/scalar";

const rankOf = (value: Scalar): number =>
    typeof value === "number"
        ? 0
        : typeof value === "string"
          ? 1
          : typeof value === "boolean"
            ? 2
            : 3;

const RUNS = /\d+|\D+/g;

/** Two strings in natural order: digit runs by their number, the rest case folded. */
function compareStrings(a: string, b: string): number {
    if (a === b) return 0;
    const left = a.toLowerCase().match(RUNS) ?? [];
    const right = b.toLowerCase().match(RUNS) ?? [];
    const n = Math.min(left.length, right.length);
    for (let i = 0; i < n; i++) {
        const x = left[i] as string;
        const y = right[i] as string;
        if (x === y) continue;
        const digits = /^\d/.test(x) && /^\d/.test(y);
        if (digits) {
            const difference = Number(x) - Number(y);
            // equal numbers with other zeros ("07", "7"): the shorter first
            if (difference !== 0) return difference;
            if (x.length !== y.length) return x.length - y.length;
        }
        return x < y ? -1 : 1;
    }
    if (left.length !== right.length) return left.length - right.length;
    // equal but for the case: a stable, total order still
    return a < b ? -1 : 1;
}

/** Two values in natural order (negative when `a` comes first). */
export function naturalCompare(a: Scalar, b: Scalar): number {
    const ranks = rankOf(a) - rankOf(b);
    if (ranks !== 0) return ranks;
    if (typeof a === "number") return a - (b as number);
    if (typeof a === "string") return compareStrings(a, b as string);
    if (typeof a === "boolean") return Number(a) - Number(b);
    return 0;
}
