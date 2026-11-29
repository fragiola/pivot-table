// A stage's memo (D4): the last result, kept while every input is the same (`===`). The document
// shares every part a command leaves alone, so an input's identity says it did not change.

/** `fn`, recomputed only when an argument differs from the last call's. */
export function memo<A extends readonly unknown[], R>(
    fn: (...args: A) => R,
): (...args: A) => R {
    let last: { args: A; result: R } | undefined;
    return (...args: A) => {
        if (
            !last ||
            last.args.length !== args.length ||
            last.args.some((arg, i) => arg !== args[i])
        ) {
            last = { args, result: fn(...args) };
        }
        return last.result;
    };
}

/** `next` when it differs from `previous` item by item, else `previous` (an identity kept). */
export const same = <V>(
    previous: readonly V[] | undefined,
    next: readonly V[],
): readonly V[] =>
    previous?.length === next.length &&
    previous.every((each, i) => each === next[i])
        ? previous
        : next;

/** The value a weak map holds for `key`, made by `create` and kept the first time. */
export function weakSlot<K extends object, V>(
    map: WeakMap<K, V>,
    key: K,
    create: () => V,
): V {
    let value = map.get(key);
    if (value === undefined) {
        value = create();
        map.set(key, value);
    }
    return value;
}
