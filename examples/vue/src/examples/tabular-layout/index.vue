<script setup lang="ts">
import {
    PivotTable,
    type PivotTableDocumentJson,
} from "@fragiola/pivot-table-vue";
import { SALES_FIELDS } from "../_kit/fields";
import { SALES } from "../_kit/sales";
import RowLayout from "./row-layout.vue";
import * as styles from "./styles";
import TableRow from "./table-row.vue";

// Two row layouts over the same configuration (`layout.set`). Compact: one header column, a tree
// whose groups expand and collapse with the arrows (a treegrid). Tabular: one header column per
// row field, each group's header spanning its rows (a grid), with its subtotal row below it.
const CONFIG: PivotTableDocumentJson = {
    version: 1,
    rows: ["region", "country", "channel"],
    cols: ["year"],
    values: [{ id: "revenue", aggregator: "sum", fields: ["revenue"] }],
    rowLayout: "tabular",
    collapsed: { rows: [["East"], ["South"], ["West"]], cols: [] },
};
</script>

<template>
    <PivotTable.Root :default-config="CONFIG" :records="SALES" :fields="SALES_FIELDS" :class="styles.root">
        <RowLayout :initial="CONFIG.rowLayout ?? 'compact'" />
        <div :class="styles.frame">
            <PivotTable.Table aria-label="Revenue by region, country, channel and year" :class="styles.table">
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
