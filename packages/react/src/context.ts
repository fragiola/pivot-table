import type {
    AreaName,
    PivotTableEngine,
    PivotTableModel,
} from "@fragiola/pivot-table";
import * as React from "react";
import type { ViewStore } from "./utils/view-store";

/**
 * The context of a `PivotTable.Root`: its model, its engine and the store its parts subscribe to.
 * The registry is erased here (a child cannot infer the root's types through context): the typed
 * surface is each hook's type argument.
 */
export interface PivotTableContextValue {
    readonly model: PivotTableModel;
    readonly engine: PivotTableEngine;
    readonly store: ViewStore;
}

export const PivotTableContext =
    React.createContext<PivotTableContextValue | null>(null);

/** The area the parts below a `PivotTable.Area` belong to (its drop indicator). */
export const AreaContext = React.createContext<AreaName | undefined>(undefined);

/** @internal the enclosing root's context; throws outside one */
export function usePivotTableContext(part: string): PivotTableContextValue {
    const context = React.useContext(PivotTableContext);
    if (!context) {
        throw new Error(`${part} must be inside PivotTable.Root`);
    }
    return context;
}
