import type {
    AnyFeature,
    DefaultTypes,
    PivotTableTypes,
} from "@fragiola/pivot-table";
import {
    createPivotTableRef,
    type PivotTableRef,
} from "./create-pivot-table-ref";

/**
 * A pivot table ref for this component (React's `usePivotTableRef`): a template that reads
 * `table.current` (a toolbar beside the table) renders again when the `[pivotTableRoot]` it is
 * given to renders or goes.
 *
 * ```html
 * <button [disabled]="!table.current" (click)="table.current?.model.run('groups.collapse-all', { axis: 'rows' })">Collapse</button>
 * <div pivotTableRoot [pivotTableRef]="table" [defaultConfig]="json" [records]="records">…</div>
 * ```
 */
export function injectPivotTableRef<
    T extends PivotTableTypes = DefaultTypes,
    F extends readonly AnyFeature[] = [],
>(): PivotTableRef<T, F> {
    return createPivotTableRef<T, F>();
}
