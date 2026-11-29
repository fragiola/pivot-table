<script setup lang="ts">
import {
    PivotTable,
    type PivotTableDocumentJson,
} from "@fragiola/pivot-table-vue";
import { SALES_FIELDS } from "../_kit/fields";
import { SALES } from "../_kit/sales";
import * as styles from "./styles";
import TableRow from "./table-row.vue";

// Right to left, as an Arabic interface reads: `dir="rtl"` on the root, and nothing else to
// change in the package. The columns run from the right, the compact tree indents from the right,
// and the arrows follow the reading direction (Left moves on to the next column, Right goes back;
// on a row group, Left expands it and goes in). The words and the digits are the app's: Arabic
// labels, and `Intl.NumberFormat` in an Arabic locale.
const CONFIG: PivotTableDocumentJson = {
    version: 1,
    rows: ["region", "category"],
    cols: ["year"],
    values: [{ id: "units", aggregator: "sum", fields: ["units"] }],
    collapsed: { rows: [["East"], ["South"], ["West"]], cols: [] },
};
</script>

<template>
    <PivotTable.Root :default-config="CONFIG" :records="SALES" :fields="SALES_FIELDS" dir="rtl" lang="ar"
        :class="styles.root">
        <p :class="styles.caption">الوحدات المباعة حسب المنطقة والفئة والسنة</p>
        <div :class="styles.frame">
            <PivotTable.Table aria-label="الوحدات حسب المنطقة والسنة" :class="styles.table">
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
