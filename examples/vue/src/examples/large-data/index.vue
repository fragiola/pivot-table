<script setup lang="ts">
import {
    type DefaultTypes,
    type PivotTableDocumentJson,
    typedPivotTable,
} from "@fragiola/pivot-table-vue";
import { virtualization } from "@fragiola/pivot-table-vue/virtualization";
import { SALES_FIELDS } from "../_kit/fields";
import { formatValue } from "../_kit/format";
import { generateSales } from "../_kit/sales";
import * as styles from "./styles";
import TableRow from "./table-row.vue";

// 100,000 sales, four row levels and two column levels: about 1,200 rows of 16 columns, every
// level aggregated. The records are indexed once and grouped once; a collapse, an order or a new
// value never goes back over them. `virtualization()` renders only the rows and columns in view
// (and a few past each edge), with the head and the row headers sticky: scrolling renders the
// lines that come into view, nothing else.
const CONFIG: PivotTableDocumentJson = {
    version: 1,
    rows: ["region", "country", "product", "month"],
    cols: ["year", "quarter"],
    values: [{ id: "units", aggregator: "sum", fields: ["units"] }],
};

const FEATURES = [
    virtualization({ estimateRowSize: 34, estimateColSize: 96, overscan: 6 }),
];

/** The primitives typed by the features of the root's model (React's type arguments). */
const PivotTable = typedPivotTable<DefaultTypes, typeof FEATURES>();

const COUNT = 100_000;

const records = generateSales(COUNT, 11);
</script>

<template>
    <div :class="styles.layout">
        <p :class="styles.caption">{{ formatValue(COUNT, "integer") }} sales, grouped once.</p>
        <PivotTable.Root :default-config="CONFIG" :records="records" :fields="SALES_FIELDS" :features="FEATURES"
            :class="styles.root">
            <PivotTable.Table aria-label="Units of 100,000 sales by region, country, product, month, year and quarter"
                :class="styles.table">
                <PivotTable.Head>
                    <PivotTable.Cols v-slot="{ rowIndex }"><TableRow :row-index="rowIndex" /></PivotTable.Cols>
                </PivotTable.Head>
                <PivotTable.Body>
                    <PivotTable.Rows v-slot="{ row }"><TableRow :row-index="row.rowIndex" /></PivotTable.Rows>
                </PivotTable.Body>
            </PivotTable.Table>
        </PivotTable.Root>
    </div>
</template>
