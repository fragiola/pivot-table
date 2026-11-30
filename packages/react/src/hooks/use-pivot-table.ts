import type {
    AnyFeature,
    DefaultTypes,
    PivotTableEngine,
    PivotTableModel,
    PivotTableTypes,
} from "@fragiola/pivot-table";
import { usePivotTableContext } from "../context";

/** What `usePivotTable` gives: the enclosing root's model and engine. */
export interface UsePivotTableResult<
    T extends PivotTableTypes = DefaultTypes,
    F extends readonly AnyFeature[] = [],
> {
    readonly model: PivotTableModel<T, F>;
    readonly engine: PivotTableEngine<F>;
}

/**
 * The enclosing `PivotTable.Root`'s model and engine (the root hook): run a command, read a key.
 * It does not re-render on a change: read what a component shows through `usePivotTableState` or
 * the part hooks.
 */
export function usePivotTable<
    T extends PivotTableTypes = DefaultTypes,
    F extends readonly AnyFeature[] = [],
>(): UsePivotTableResult<T, F> {
    const { model, engine } = usePivotTableContext("usePivotTable");
    return {
        model: model as unknown as PivotTableModel<T, F>,
        engine: engine as unknown as PivotTableEngine<F>,
    };
}
