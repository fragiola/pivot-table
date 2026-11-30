// Shaped like Dockable's `useModelState` (fragiola/dockable, packages/react/src/hooks/
// use-model-state.ts), same author and licence, in Angular's terms: a computed signal of a selection
// of the model, whose readers refresh only when it changes.
import {
    computed,
    DestroyRef,
    inject,
    type Signal,
    signal,
} from "@angular/core";
import type {
    AnyFeature,
    DefaultTypes,
    PivotTableModel,
    PivotTableTypes,
} from "@fragiola/pivot-table";
import { injectContext } from "@fragiola/pivot-table-angular/internal";

/** The options of `injectPivotTableState`. */
export interface InjectPivotTableStateOptions<
    T extends PivotTableTypes = DefaultTypes,
    F extends readonly AnyFeature[] = [],
    S = unknown,
> {
    /** the model to read; default: the enclosing `[pivotTableRoot]`'s (then it needs one) */
    model?: PivotTableModel<T, F> | undefined;
    /** whether two selections are the same, so what reads it does not refresh (`Object.is`) */
    isEqual?: ((a: S, b: S) => boolean) | undefined;
}

/**
 * A value selected from the model (`model.get(...)`, `model.is(...)`), as a signal that changes
 * only when the selection does (`isEqual`, `Object.is` by default). The selector runs again after
 * each change of the model (and of a signal it reads: an input); keep it pure. Inside a
 * `[pivotTableRoot]` it reads the root's model (another model on the root is read too); pass
 * `model` to read one anywhere. Call it in an injection context (a field initializer).
 *
 * ```ts
 * protected readonly config = injectPivotTableState((model) => model.get("pivot-table-json"));
 * ```
 */
export function injectPivotTableState<
    T extends PivotTableTypes = DefaultTypes,
    F extends readonly AnyFeature[] = [],
    S = unknown,
>(
    selector: (model: PivotTableModel<T, F>) => S,
    options: InjectPivotTableStateOptions<T, F, S> = {},
): Signal<S> {
    const { isEqual = Object.is } = options;
    const given = options.model;
    let read: () => PivotTableModel<T, F>;
    if (given) {
        const changes = signal(0);
        const stop = given.subscribe(() => changes.update((n) => n + 1));
        inject(DestroyRef).onDestroy(stop);
        read = () => {
            changes();
            return given;
        };
    } else {
        const { instance } = injectContext("injectPivotTableState");
        read = () => {
            const { model, store } = instance();
            store.version();
            return model as unknown as PivotTableModel<T, F>;
        };
    }
    return computed(() => selector(read()), { equal: isEqual });
}
