<script setup lang="ts">
import {
    type Announcement,
    type AreaName,
    createPivotTableModel,
    PivotTable,
    type PivotTableDocumentJson,
} from "@fragiola/pivot-table-vue";
import { dragAndDrop } from "@fragiola/pivot-table-vue/drag-and-drop";
import { ref } from "vue";
import { announcementText } from "../_kit/announce";
import { SALES_FIELDS } from "../_kit/fields";
import { SALES } from "../_kit/sales";
import AreaPanel from "./area-panel.vue";
import * as styles from "./styles";
import TableRow from "./table-row.vue";

// The whole pivot table UI, assembled from the parts: the field list's four areas, whose fields
// drag between them (`dragAndDrop()`: the pointer, or Space, the arrows and Enter on a field),
// each field's filter menu, each value's aggregator and fields, each axis' order, and a live region
// that says what happened in the app's words. The package renders none of these controls: the
// composables give their state and their commands.
const CONFIG: PivotTableDocumentJson = {
    version: 1,
    rows: ["region"],
    cols: ["year"],
    values: [{ id: "revenue", aggregator: "sum", fields: ["revenue"] }],
};

const FEATURES = [dragAndDrop()];

const AREAS: readonly AreaName[] = ["unused", "rows", "cols", "values"];

const model = createPivotTableModel(CONFIG, {
    records: SALES,
    fields: SALES_FIELDS,
    features: FEATURES,
});
const message = ref("");

function announce(announcement: Announcement) {
    const text = announcementText(announcement, model.get("pivot-table-json"));
    if (text) message.value = text;
}
</script>

<template>
    <PivotTable.Root :model="model" :class="styles.root" @announce="announce">
        <p id="full-ui-help" :class="styles.srOnly">
            Press Space to move a field, the arrow keys to choose its place, Enter to drop it.
        </p>
        <PivotTable.Areas :class="styles.areas">
            <AreaPanel v-for="area in AREAS" :key="area" :area="area" />
        </PivotTable.Areas>
        <div :class="styles.frame">
            <PivotTable.Table aria-label="Sales" :class="styles.table">
                <PivotTable.Head>
                    <PivotTable.Cols v-slot="{ rowIndex }"><TableRow :row-index="rowIndex" /></PivotTable.Cols>
                </PivotTable.Head>
                <PivotTable.Body>
                    <PivotTable.Rows v-slot="{ row }"><TableRow :row-index="row.rowIndex" /></PivotTable.Rows>
                </PivotTable.Body>
            </PivotTable.Table>
        </div>
        <p role="status" :class="styles.srOnly">{{ message }}</p>
    </PivotTable.Root>
</template>
