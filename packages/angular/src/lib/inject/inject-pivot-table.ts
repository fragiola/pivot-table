import { computed, type Signal } from "@angular/core";
import type {
    AnyFeature,
    DefaultTypes,
    PivotTableEngine,
    PivotTableModel,
    PivotTableTypes,
} from "@fragiola/pivot-table";
import { injectContext } from "@fragiola/pivot-table-angular/internal";

/** What `injectPivotTable` gives: the root's model and engine, typed by the caller. */
export interface InjectPivotTableResult<
    T extends PivotTableTypes = DefaultTypes,
    F extends readonly AnyFeature[] = [],
> {
    /** the root's model: `model().run("group.toggle", …)`, `model().can(…)` */
    readonly model: Signal<PivotTableModel<T, F>>;
    /** the root's engine: its keys (`engine().get("part-attributes-by", …)`), a feature's */
    readonly engine: Signal<PivotTableEngine<F>>;
}

/**
 * The enclosing `[pivotTableRoot]`'s model and engine (React's `usePivotTable`), for the app's own
 * buttons and the engine's verbs; another model on the root is another value. Pass the registry as
 * the type argument (`injectPivotTable<Types>()`): a child cannot infer it through injection. Call
 * it in an injection context, and read its signals once the root's inputs are set (a template, an
 * event, not a constructor). It holds no table state: what reads it renders again only for
 * another model; read what a view shows through `injectPivotTableState` or the part injection
 * functions.
 */
export function injectPivotTable<
    T extends PivotTableTypes = DefaultTypes,
    F extends readonly AnyFeature[] = [],
>(): InjectPivotTableResult<T, F> {
    const { instance } = injectContext("injectPivotTable");
    return {
        model: computed(
            () => instance().model as unknown as PivotTableModel<T, F>,
        ),
        engine: computed(
            () => instance().engine as unknown as PivotTableEngine<F>,
        ),
    };
}
