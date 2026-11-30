// Shaped like Dockable's `useModelState` (fragiola/dockable, packages/react/src/hooks/
// use-model-state.ts), same author and licence: a selection of the model, re-rendering only when it
// changes.
import type {
    AnyFeature,
    DefaultTypes,
    PivotTableModel,
    PivotTableTypes,
} from "@fragiola/pivot-table";
import * as React from "react";
import { PivotTableContext } from "../context";

/** The options of `usePivotTableState`. */
export interface UsePivotTableStateOptions<
    T extends PivotTableTypes = DefaultTypes,
    F extends readonly AnyFeature[] = [],
    S = unknown,
> {
    /** the model to read; default: the enclosing `PivotTable.Root`'s (then the hook needs one) */
    model?: PivotTableModel<T, F> | undefined;
    /** whether two selections are the same, so the component does not re-render (`Object.is`) */
    isEqual?: ((a: S, b: S) => boolean) | undefined;
}

/**
 * A value selected from the model (`model.get(...)`, `model.is(...)`), re-rendering the component
 * only when the selection changes (`isEqual`, `Object.is` by default). The selector runs once per
 * state of the model (its document and records); keep it pure. Inside a `PivotTable.Root` it reads
 * the root's model; pass `model` to read one anywhere.
 *
 * ```ts
 * const config = usePivotTableState((model) => model.get("pivot-table-json"));
 * const rows = usePivotTableState<Types, [], number>((model) => model.get("fields").length);
 * ```
 */
export function usePivotTableState<
    T extends PivotTableTypes = DefaultTypes,
    F extends readonly AnyFeature[] = [],
    S = unknown,
>(
    selector: (model: PivotTableModel<T, F>) => S,
    options: UsePivotTableStateOptions<T, F, S> = {},
): S {
    const { isEqual = Object.is } = options;
    const context = React.useContext(PivotTableContext);
    const model =
        options.model ??
        (context?.model as unknown as PivotTableModel<T, F> | undefined);
    if (!model) {
        throw new Error(
            "usePivotTableState must be used inside PivotTable.Root, or be given a model",
        );
    }
    const latest = React.useRef({ selector, isEqual });
    latest.current = { selector, isEqual };
    // the last selection and what it came from: a new state (document or records), model or
    // selector (a closure over new props) selects again
    const cache = React.useRef<
        | {
              document: unknown;
              records: unknown;
              model: PivotTableModel<T, F>;
              selector: typeof selector;
              value: S;
          }
        | undefined
    >(undefined);
    const subscribe = React.useCallback(
        (onChange: () => void) => model.subscribe(() => onChange()),
        [model],
    );
    const getSnapshot = (): S => {
        const base = model as unknown as PivotTableModel;
        const document = base.get("pivot-table-json");
        const records = base.get("records");
        const current = latest.current.selector;
        const previous = cache.current;
        if (
            previous?.document === document &&
            previous.records === records &&
            previous.model === model &&
            previous.selector === current
        ) {
            return previous.value;
        }
        const value = current(model);
        const kept =
            previous !== undefined &&
            previous.model === model &&
            latest.current.isEqual(previous.value, value)
                ? previous.value
                : value;
        cache.current = {
            document,
            records,
            model,
            selector: current,
            value: kept,
        };
        return kept;
    };
    return React.useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}
