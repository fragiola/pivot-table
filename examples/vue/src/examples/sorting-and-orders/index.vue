<script setup lang="ts">
import {
    type FieldConfig,
    PivotTable,
    type PivotTableDocumentJson,
} from "@fragiola/pivot-table-vue";
import { SALES_FIELDS } from "../_kit/fields";
import { SALES } from "../_kit/sales";
import OrderButton from "./order-button.vue";
import * as styles from "./styles";
import TableRow from "./table-row.vue";

// Two kinds of order. By key: the months in the order of a fiscal year that starts in April, an
// explicit order of the field (`fields: [{ name: "month", order: [...] }]`); the years in natural
// order, newest first. By value: the months ranked by their revenue total. `useOrderControl` gives
// each button its state and its `order.set`.
const FISCAL_MONTHS = [4, 5, 6, 7, 8, 9, 10, 11, 12, 1, 2, 3];

const FIELDS: readonly FieldConfig[] = SALES_FIELDS.map((field) =>
    field.name === "month" ? { ...field, order: FISCAL_MONTHS } : field,
);

const CONFIG: PivotTableDocumentJson = {
    version: 1,
    rows: ["month"],
    cols: ["year"],
    values: [{ id: "revenue", aggregator: "sum", fields: ["revenue"] }],
    order: {
        rows: { by: "key", direction: "asc" },
        cols: { by: "key", direction: "desc" },
    },
};
</script>

<template>
    <PivotTable.Root :default-config="CONFIG" :records="SALES" :fields="FIELDS" :class="styles.root">
        <fieldset :class="styles.toolbar" aria-label="Order the months">
            <OrderButton label="Fiscal year" />
            <OrderButton label="Revenue" value-id="revenue" />
        </fieldset>
        <div :class="styles.frame">
            <PivotTable.Table aria-label="Revenue by month and year" :class="styles.table">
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
