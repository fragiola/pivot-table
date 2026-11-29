<script setup lang="ts">
import {
    PivotTable,
    type PivotTableDocumentJson,
} from "@fragiola/pivot-table-vue";
import { SALES_FIELDS } from "../_kit/fields";
import { SALES } from "../_kit/sales";
import * as styles from "./styles";
import TableRow from "./table-row.vue";
import ValuesAxis from "./values-axis.vue";

// Several values side by side: revenue, units and the average order, each with its own
// aggregator. With two values or more, the values make a header level of their own, on the
// columns or on the rows (`values.set-axis`); each value's cells read in its own style.
const CONFIG: PivotTableDocumentJson = {
    version: 1,
    rows: ["category"],
    cols: ["year"],
    values: [
        { id: "revenue", aggregator: "sum", fields: ["revenue"] },
        { id: "units", aggregator: "sum", fields: ["units"] },
        { id: "average", aggregator: "average", fields: ["revenue"] },
    ],
    valuesAxis: "cols",
};
</script>

<template>
    <PivotTable.Root :default-config="CONFIG" :records="SALES" :fields="SALES_FIELDS" :class="styles.root">
        <ValuesAxis :initial="CONFIG.valuesAxis ?? 'cols'" />
        <div :class="styles.frame">
            <PivotTable.Table aria-label="Revenue, units and average order by category and year" :class="styles.table">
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
