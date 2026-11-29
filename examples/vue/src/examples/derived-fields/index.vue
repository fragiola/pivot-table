<script setup lang="ts">
import {
    type FieldConfig,
    PivotTable,
    type PivotTableDocumentJson,
} from "@fragiola/pivot-table-vue";
import { bin, datePart } from "@fragiola/pivot-table-vue/derive";
import { SALES_FIELDS } from "../_kit/fields";
import { SALES } from "../_kit/sales";
import * as styles from "./styles";
import TableRow from "./table-row.vue";

// Fields the records do not have, computed from the ones they do, once per record when the records
// are indexed (`derive` in the fields config): the order's year and quarter read from its date
// (`datePart`, in UTC), and its size, the units binned by tens (`bin`: a bin's lower bound, a
// number, so the bins sort as numbers). A derived field groups, filters and orders like any other.
const FIELDS: readonly FieldConfig[] = [
    ...SALES_FIELDS,
    { name: "orderYear", derive: datePart("date", "year") },
    { name: "orderQuarter", derive: datePart("date", "quarter") },
    { name: "size", derive: bin("units", 10) },
];

const CONFIG: PivotTableDocumentJson = {
    version: 1,
    rows: ["orderYear", "orderQuarter"],
    cols: ["size"],
    values: [{ id: "orders", aggregator: "count", fields: [] }],
    collapsed: { rows: [[2023], [2024]], cols: [] },
};
</script>

<template>
    <PivotTable.Root :default-config="CONFIG" :records="SALES" :fields="FIELDS" :class="styles.root">
        <div :class="styles.frame">
            <PivotTable.Table aria-label="Orders by order year, quarter and size" :class="styles.table">
                <!-- the slots read only their scope: Vue keeps them the same, so a row renders
                     again only when it changed -->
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
