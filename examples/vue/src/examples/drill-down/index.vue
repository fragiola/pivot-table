<script setup lang="ts">
import {
    type CellState,
    createPivotTableModel,
    PivotTable,
    type PivotTableDocumentJson,
} from "@fragiola/pivot-table-vue";
import { provide, shallowRef } from "vue";
import { Dialog } from "#/components/ui/dialog";
import { SALES_FIELDS } from "../_kit/fields";
import { SALES } from "../_kit/sales";
import { DRILL } from "./drill";
import Records from "./records.vue";
import * as styles from "./styles";
import TableRow from "./table-row.vue";

// Drill-down: the records behind a cell. A click on a cell, or Enter on it, opens a dialog with its
// sales: `cell-records-by` gives them, from the cell's row and column keys (`useCell`'s state). The
// cells are your own `td`s here, wired by the composable `useCell`, so they take a click and a key.
const CONFIG: PivotTableDocumentJson = {
    version: 1,
    rows: ["category", "product"],
    cols: ["year"],
    values: [{ id: "revenue", aggregator: "sum", fields: ["revenue"] }],
    collapsed: { rows: [["Office"], ["Tech"]], cols: [] },
};

const model = createPivotTableModel(CONFIG, {
    records: SALES,
    fields: SALES_FIELDS,
});
// the cell shown, kept while the dialog closes
const shown = shallowRef<CellState | null>(null);
const open = shallowRef(false);
provide(DRILL, (cell) => {
    if (cell.count === 0) return;
    shown.value = cell;
    open.value = true;
});
</script>

<template>
    <PivotTable.Root :model="model" :class="styles.root">
        <p :class="styles.hint">Click a cell, or press Enter on it, to see its sales.</p>
        <div :class="styles.frame">
            <PivotTable.Table aria-label="Revenue by category, product and year" :class="styles.table">
                <PivotTable.Head>
                    <PivotTable.Cols v-slot="{ rowIndex }"><TableRow :row-index="rowIndex" /></PivotTable.Cols>
                </PivotTable.Head>
                <PivotTable.Body>
                    <PivotTable.Rows v-slot="{ row }"><TableRow :row-index="row.rowIndex" /></PivotTable.Rows>
                </PivotTable.Body>
            </PivotTable.Table>
        </div>
        <Dialog.Root v-model:open="open">
            <Dialog.Portal>
                <Dialog.Backdrop />
                <Dialog.Content :class="styles.dialog">
                    <Records v-if="shown" :model="model" :cell="shown" />
                </Dialog.Content>
            </Dialog.Portal>
        </Dialog.Root>
    </PivotTable.Root>
</template>
