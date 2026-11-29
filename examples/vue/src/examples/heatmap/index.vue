<script setup lang="ts">
import {
    PivotTable,
    type PivotTableDocumentJson,
} from "@fragiola/pivot-table-vue";
import { provide, ref } from "vue";
import { SegmentedControl } from "#/components/ui/segmented-control";
import { SALES_FIELDS } from "../_kit/fields";
import { SALES } from "../_kit/sales";
import { SCOPE, type Scope } from "./scope";
import * as styles from "./styles";
import TableRow from "./table-row.vue";

// A heatmap is data, not a look: `value-scale-by` gives the smallest and largest value of the
// leaf cells (all of them, one row's or one column's), and each cell paints its place on that
// scale its own way, here a layer of the theme's heat colour. Totals stay plain.
const CONFIG: PivotTableDocumentJson = {
    version: 1,
    rows: ["product"],
    cols: ["month"],
    values: [{ id: "units", aggregator: "sum", fields: ["units"] }],
};

const SCOPES = [
    { value: "all", label: "Whole table" },
    { value: "row", label: "Each row" },
    { value: "col", label: "Each column" },
] as const;

/** The scale the cells read: every cell's, their row's, or their column's. */
const scope = ref<Scope>("all");
provide(SCOPE, scope);

function setScope(value: unknown) {
    if (SCOPES.some((each) => each.value === value))
        scope.value = value as Scope;
}
</script>

<template>
    <PivotTable.Root :default-config="CONFIG" :records="SALES" :fields="SALES_FIELDS" :class="styles.root">
        <div :class="styles.toolbar">
            <SegmentedControl.Root aria-label="Scale" :model-value="scope" @update:model-value="setScope">
                <SegmentedControl.Item v-for="each in SCOPES" :key="each.value" :value="each.value">
                    <SegmentedControl.ItemText>{{ each.label }}</SegmentedControl.ItemText>
                </SegmentedControl.Item>
            </SegmentedControl.Root>
            <p :class="styles.legend">
                Fewer units
                <span aria-hidden="true" :class="styles.legendScale" />
                More units
            </p>
        </div>
        <div :class="styles.frame">
            <PivotTable.Table aria-label="Units by product and month" :class="styles.table">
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
