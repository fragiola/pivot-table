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
 * The enclosing `PivotTable.Root`'s model and engine (the root composable), for the app's own
 * buttons (`model.run`, `model.can`) and the engine's verbs. Call it in `setup`. It is no reactive
 * state: a component that calls it renders again only for its own reasons; read through the part
 * composables for that.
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
