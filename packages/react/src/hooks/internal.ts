// The hooks only the primitives and the part hooks call: the snapshot every part renders from.
import * as React from "react";
import { type PivotTableContextValue, usePivotTableContext } from "../context";
import { equal, share } from "../utils/equal";

/** @internal `useLayoutEffect` in a browser, `useEffect` on the server (where it would warn) */
export const useIsomorphicLayoutEffect =
    typeof document > "u" ? React.useEffect : React.useLayoutEffect;

interface Snapshot<S> {
    readonly context: PivotTableContextValue;
    readonly key: string;
    readonly version: number;
    readonly value: S;
}

/**
 * @internal what a part shows: `read` of the model and the engine, read again on each change of the
 * root's store (or of `key`, which names what `read` depends on) and kept, the same object so that
 * React skips the render, while nothing in it differs (a part of it that did not change keeps its
 * identity too: `share`).
 */
export function useView<S>(
    part: string,
    key: string,
    read: (context: PivotTableContextValue, last: S | undefined) => S,
): S {
    const context = usePivotTableContext(part);
    const cache = React.useRef<Snapshot<S>>(null);
    const get = () => {
        const version = context.store.version();
        const last = cache.current;
        const same = last?.context === context;
        if (same && last.key === key && last.version === version) {
            return last.value;
        }
        const next = read(context, same ? last.value : undefined);
        const value = same ? share(last.value, next) : next;
        cache.current = { context, key, version, value };
        return value;
    };
    return React.useSyncExternalStore(context.store.subscribe, get, get);
}

/** @internal a stable function that calls the latest `callback` */
export function useEvent<A extends unknown[], R>(
    callback: (...args: A) => R,
): (...args: A) => R {
    const latest = React.useRef(callback);
    latest.current = callback;
    return React.useCallback((...args: A) => latest.current(...args), []);
}

/** @internal `value`, or the last one this component gave while it holds the same data */
export function useShared<V>(value: V): V {
    const last = React.useRef<{ value: V }>(null);
    if (!last.current || !equal(last.current.value, value)) {
        last.current = { value };
    }
    return last.current.value;
}
