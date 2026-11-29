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
 * A pivot table ref for this component (call it in `setup`): a render that reads `table.current`
 * (a toolbar beside the table) renders again when the `PivotTable.Root` it is given to mounts or
 * unmounts.
 *
 * ```vue
 * <script setup lang="ts">
 * const table = usePivotTableRef<Types>();
 * </script>
 * <template>
 *     <button :disabled="!table.current" @click="table.current?.model.run('groups.collapse-all', { axis: 'rows' })">Collapse</button>
 *     <PivotTable.Root :pivot-table-ref="table" :default-config="json" :records="records">…</PivotTable.Root>
 * </template>
 * ```
 */
export function usePivotTableRef<
    T extends PivotTableTypes = DefaultTypes,
    F extends readonly AnyFeature[] = [],
>(): PivotTableRef<T, F> {
    return createPivotTableRef<T, F>();
}
