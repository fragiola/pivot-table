// Shaped like Dockable's `useModelState` (fragiola/dockable, packages/react/src/hooks/
// use-model-state.ts), same author and licence, in Vue's terms: a computed selection of the model,
// whose dependents update only when it changes.
import type {
    AnyFeature,
    DefaultTypes,
    PivotTableModel,
    PivotTableTypes,
} from "@fragiola/pivot-table";
import {
    type ComputedRef,
    computed,
    getCurrentScope,
    onScopeDispose,
    shallowRef,
} from "vue";
import { usePivotTableContext } from "../context";

/** The options of `usePivotTableState`. */
export interface UsePivotTableStateOptions<
    T extends PivotTableTypes = DefaultTypes,
    F extends readonly AnyFeature[] = [],
    S = unknown,
> {
    /** the model to read; default: the enclosing `PivotTable.Root`'s (then it needs one) */
    model?: PivotTableModel<T, F> | undefined;
    /** whether two selections are the same, so what reads it does not update (`Object.is`) */
    isEqual?: ((a: S, b: S) => boolean) | undefined;
}

/**
 * A value selected from the model (`model.get(...)`, `model.is(...)`), as a computed ref that
 * changes only when the selection does (`isEqual`, `Object.is` by default). The selector runs again
 * after each change of the model (and of a reactive value it reads: a prop); keep it pure. Inside a
 * `PivotTable.Root` it reads the root's model; pass `model` to read one anywhere. Call it in `setup`.
 *
 * ```ts
 * const config = usePivotTableState((model) => model.get("pivot-table-json"));
 * ```
 */
export function usePivotTableState<
    T extends PivotTableTypes = DefaultTypes,
    F extends readonly AnyFeature[] = [],
    S = unknown,
>(
    selector: (model: PivotTableModel<T, F>) => S,
    options: UsePivotTableStateOptions<T, F, S> = {},
): ComputedRef<S> {
    const { isEqual = Object.is } = options;
    let read: () => PivotTableModel<T, F>;
    let version: () => number;
    const given = options.model;
    if (given) {
        const changes = shallowRef(0);
        const stop = given.subscribe(() => {
            changes.value++;
        });
        if (getCurrentScope()) onScopeDispose(stop);
        read = () => given;
        version = () => changes.value;
    } else {
        const context = usePivotTableContext("usePivotTableState");
        read = () => context.model as unknown as PivotTableModel<T, F>;
        version = context.store.version;
    }
    return computed((last?: S) => {
        version();
        const next = selector(read());
        return last !== undefined && isEqual(last, next) ? last : next;
    });
}
