// What a `[pivotTableRoot]` shares with its parts, and a `[pivotTableArea]` with the parts inside it
// (its drop indicator). The root's model and engine are erased here (a child cannot infer the root's
// registry through injection): the typed surface is each injection function's type argument. The
// instance is a signal: another model is another instance, which every part reads again (a new page
// size is set on the same engine).
import { InjectionToken, inject, type Signal } from "@angular/core";
import type {
    AreaName,
    PivotTableEngine,
    PivotTableModel,
} from "@fragiola/pivot-table";
import type { ViewStore } from "./view-store";

/** One pivot table: a model, the engine the root made of it and the store its parts read. */
export interface PivotTableInstance {
    readonly model: PivotTableModel;
    readonly engine: PivotTableEngine;
    readonly store: ViewStore;
}

/** The context of a `[pivotTableRoot]`: its instance, another one for another model. */
export interface PivotTableContext {
    readonly instance: Signal<PivotTableInstance>;
}

/** the root's context */
export const PIVOT_TABLE_CONTEXT = new InjectionToken<PivotTableContext>(
    "PivotTable",
);

/** the area the parts inside a `[pivotTableArea]` belong to (its drop indicator) */
export const PIVOT_TABLE_AREA = new InjectionToken<() => AreaName>(
    "PivotTableArea",
);

/** the enclosing root's context; throws outside one, naming the part */
export function injectContext(part: string): PivotTableContext {
    const context = inject(PIVOT_TABLE_CONTEXT, { optional: true });
    if (!context) {
        throw new Error(`${part} must be inside [pivotTableRoot]`);
    }
    return context;
}
