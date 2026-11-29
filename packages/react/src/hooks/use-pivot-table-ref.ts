import type {
    AnyFeature,
    DefaultTypes,
    PivotTableTypes,
} from "@fragiola/pivot-table";
import * as React from "react";
import {
    createPivotTableRef,
    type PivotTableRef,
    subscribePivotTableRef,
} from "./create-pivot-table-ref";

/**
 * A pivot table ref kept by this component, which re-renders when the `PivotTable.Root` it is
 * given to mounts or unmounts: read `table.current` in render (a toolbar beside the table) or in
 * handlers.
 *
 * ```tsx
 * const table = usePivotTableRef<Types>();
 * <button onClick={() => table.current?.model.run("groups.collapse-all", { axis: "rows" })}>Collapse</button>
 * <PivotTable.Root pivotTableRef={table} defaultConfig={json} records={records}>…</PivotTable.Root>
 * ```
 */
export function usePivotTableRef<
    T extends PivotTableTypes = DefaultTypes,
    F extends readonly AnyFeature[] = [],
>(): PivotTableRef<T, F> {
    const [ref] = React.useState(() => createPivotTableRef<T, F>());
    const subscribe = React.useCallback(
        (onChange: () => void) => subscribePivotTableRef(ref, onChange),
        [ref],
    );
    const snapshot = () => ref.current;
    React.useSyncExternalStore(subscribe, snapshot, () => null);
    return ref;
}
