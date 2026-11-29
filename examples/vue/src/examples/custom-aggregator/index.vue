<script setup lang="ts">
import {
    builtInAggregators,
    defineAggregator,
    PivotTable,
    type PivotTableDocumentJson,
} from "@fragiola/pivot-table-vue";
import { median } from "@fragiola/pivot-table-vue/aggregators/stats";
import { SALES_FIELDS } from "../_kit/fields";
import { SALES } from "../_kit/sales";
import * as styles from "./styles";
import TableRow from "./table-row.vue";

// An aggregator is a plain spec (`defineAggregator`): an accumulator made per cell (`init`), fed
// each of the cell's records (`push`), read once (`value`). This one is the share of orders worth
// more than a threshold, an option of the value (`options: { over: 1000 }`); its kind, `ratio`,
// tells the app to read it as a percentage. `median` comes from `/aggregators/stats`.
const bigOrders = defineAggregator<{ over: number; big: number; all: number }>({
    id: "bigOrders",
    inputs: 1,
    kind: "ratio",
    // the options are read once, when the accumulator is made
    init: (options) => ({
        over: typeof options.over === "number" ? options.over : 1000,
        big: 0,
        all: 0,
    }),
    push(acc, value) {
        if (typeof value !== "number") return acc;
        acc.all += 1;
        if (value > acc.over) acc.big += 1;
        return acc;
    },
    value: (acc) => (acc.all === 0 ? null : acc.big / acc.all),
});

const AGGREGATORS = [...builtInAggregators, median, bigOrders];

const CONFIG: PivotTableDocumentJson = {
    version: 1,
    rows: ["category"],
    cols: [],
    values: [
        { id: "revenue", aggregator: "sum", fields: ["revenue"] },
        { id: "median", aggregator: "median", fields: ["revenue"] },
        {
            id: "big",
            aggregator: "bigOrders",
            fields: ["revenue"],
            options: { over: 1000 },
        },
    ],
};
</script>

<template>
    <PivotTable.Root :default-config="CONFIG" :records="SALES" :fields="SALES_FIELDS" :aggregators="AGGREGATORS"
        :class="styles.root">
        <div :class="styles.frame">
            <PivotTable.Table aria-label="Revenue, median order and share of big orders by category" :class="styles.table">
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
