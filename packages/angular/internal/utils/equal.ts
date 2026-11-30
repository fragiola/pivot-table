// From packages/react/src/utils/equal.ts (packages/vue's is the same). Structural equality of the
// plain data a part shows (attribute records, the core's frozen cells, lines and headers, small
// lists): what keeps a part's computed the same object, so Angular refreshes no view that reads it,
// when a new read holds the same values. A regroup makes new key arrays and new header objects with
// the same contents; this sees them as the same.

/** Whether two plain values (scalars, arrays, plain objects) hold the same data. */
export function equal(a: unknown, b: unknown): boolean {
    if (Object.is(a, b)) return true;
    if (
        typeof a !== "object" ||
        typeof b !== "object" ||
        a === null ||
        b === null
    ) {
        return false;
    }
    if (Array.isArray(a)) {
        if (!Array.isArray(b) || a.length !== b.length) return false;
        for (let i = 0; i < a.length; i++) {
            if (!equal(a[i], b[i])) return false;
        }
        return true;
    }
    if (Array.isArray(b)) return false;
    const keys = Object.keys(a);
    if (keys.length !== Object.keys(b).length) return false;
    for (const key of keys) {
        if (
            !Object.hasOwn(b, key) ||
            !equal(
                (a as Record<string, unknown>)[key],
                (b as Record<string, unknown>)[key],
            )
        ) {
            return false;
        }
    }
    return true;
}

const isPlain = (value: unknown): value is Record<string, unknown> =>
    typeof value === "object" && value !== null && !Array.isArray(value);

/**
 * `next`, sharing with `last` every part that holds the same data: `last` itself when all of it
 * does, else a copy of `next` whose equal entries are `last`'s (and in a list, whose equal items
 * by index are; an item that differs stays `next`'s own object). A list whose items mostly stayed
 * keeps those items' identity, so their items' views are not refreshed again.
 */
export function share<V>(last: unknown, next: V): V {
    if (equal(last, next)) return last as V;
    if (Array.isArray(last) && Array.isArray(next)) {
        return next.map((item, i) =>
            equal(last[i], item) ? last[i] : item,
        ) as V;
    }
    if (isPlain(last) && isPlain(next)) {
        const out: Record<string, unknown> = {};
        for (const key of Object.keys(next))
            out[key] = share(last[key], next[key]);
        return out as V;
    }
    return next;
}

/**
 * `next`, each item replaced by the item of `last` with the same key when it holds the same data
 * (`last` itself when every item is kept in the same order): a window's lines keep their identity
 * when it scrolls by some of them.
 */
export function shareBy<V>(
    last: readonly V[] | undefined,
    next: readonly V[],
    keyOf: (item: V) => string,
): readonly V[] {
    const before = new Map(last?.map((item) => [keyOf(item), item]));
    let same = last?.length === next.length;
    const kept = next.map((item, i) => {
        const old = before.get(keyOf(item));
        if (old !== undefined && equal(old, item)) {
            if (last?.[i] !== old) same = false;
            return old;
        }
        same = false;
        return item;
    });
    return same && last ? last : kept;
}
