<script setup lang="ts">
import {
    PivotTable,
    type PivotTableDocumentJson,
} from "@fragiola/pivot-table-vue";
import { SALES_FIELDS } from "../_kit/fields";
import { SALES } from "../_kit/sales";
import * as styles from "./styles";
import TableControls from "./table-controls.vue";
import TableRow from "./table-row.vue";

// Subtotals at every level and grand totals on both axes, each switched on or off
// (`totals.set`), and groups collapsed one by one (their toggles, Enter or Space on a header) or
// all at once (`groups.collapse-all`, `groups.expand-all`). Every level is aggregated once:
// switching a total or collapsing a group only changes which lines show.
const CONFIG: PivotTableDocumentJson = {
    version: 1,
    rows: ["category", "product"],
    cols: ["year", "quarter"],
    values: [{ id: "units", aggregator: "sum", fields: ["units"] }],
    collapsed: { rows: [], cols: [[2023], [2024]] },
};
</script>

<template>
    <PivotTable.Root :default-config="CONFIG" :records="SALES" :fields="SALES_FIELDS" :class="styles.root">
        <TableControls />
        <div :class="styles.frame">
            <PivotTable.Table aria-label="Units by category, product, year and quarter" :class="styles.table">
                <PivotTable.Head>
                    <PivotTable.Cols v-slot="{ rowIndex }"><TableRow :row-index="rowIndex" /></PivotTable.Cols>
                </PivotTable.Head>
                <PivotTable.Body>
                    <PivotTable.Rows v-slot="{ row }"><TableRow :row-index="row.rowIndex" /></PivotTable.Rows>
                </PivotTable.Body>
            </PivotTable.Table>
        </div>
    </PivotTable.Root>
</template>
