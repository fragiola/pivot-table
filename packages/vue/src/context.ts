// The injections of the PivotTable primitives. The root's context never changes while its model
// and engine stay (another model remounts what is inside the root): each part reads what it shows
// through a computed on the store's version, kept while nothing in it differs, so a change
// re-renders only the parts whose value or attributes changed. The model's state is frozen data,
// never made reactive: only the store's version is a ref.
import type {
    AreaName,
    PivotTableEngine,
    PivotTableModel,
} from "@fragiola/pivot-table";
import { type InjectionKey, inject } from "vue";
import type { ViewStore } from "./utils/view-store";

/**
 * The context of a `PivotTable.Root`: its model, its engine and the store its parts subscribe to.
 * The registry is erased here (a child cannot infer the root's types through injection): the typed
 * surface is each composable's type argument, and `typedPivotTable<T, F>()`.
 */
export interface PivotTableContextValue {
    readonly model: PivotTableModel;
    readonly engine: PivotTableEngine;
    readonly store: ViewStore;
}

export const PivotTableKey: InjectionKey<PivotTableContextValue> =
    Symbol("PivotTable");

/** The area the parts below a `PivotTable.Area` belong to (its drop indicator). */
export const AreaKey: InjectionKey<() => AreaName> = Symbol("PivotTableArea");

/** @internal the enclosing root's context; throws outside one */
export function usePivotTableContext(part: string): PivotTableContextValue {
    const context = inject(PivotTableKey, null);
    if (!context) {
        throw new Error(`${part} must be inside PivotTable.Root`);
    }
    return context;
}
