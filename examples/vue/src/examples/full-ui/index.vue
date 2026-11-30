<script setup lang="ts">
import {
    type Announcement,
    type AreaName,
    createPivotTableModel,
    PivotTable,
    type PivotTableDocumentJson,
} from "@fragiola/pivot-table-vue";
import {
    DragPreview,
    dragAndDrop,
} from "@fragiola/pivot-table-vue/drag-and-drop";
import { ref } from "vue";
import { announcementText } from "../_kit/announce";
import { SALES_FIELDS } from "../_kit/fields";
import { SALES } from "../_kit/sales";
import AreaZone from "./area-zone.vue";
import FieldChip from "./field-chip.vue";
import * as styles from "./styles";
import TableRow from "./table-row.vue";

// The whole pivot table UI, assembled from the parts: one builder where the field list's areas
// frame the table (the fields aside, the columns above it, the rows beside it, the values where
// they meet), whose fields drag between them (`dragAndDrop()`: the pointer, with a chip following
// it, or Space, the arrows and Enter on a field), each field's filter menu, each value's
// aggregator and fields, each axis' order, and a live region that says what happened in the app's
// words. The package renders none of these controls: the composables give their state and their
// commands.
const CONFIG: PivotTableDocumentJson = {
    version: 1,
    rows: ["region"],
    cols: ["year"],
    values: [{ id: "revenue", aggregator: "sum", fields: ["revenue"] }],
};

const FEATURES = [dragAndDrop()];

const AREAS: readonly AreaName[] = ["unused", "values", "cols", "rows"];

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
        <div :class="styles.builder">
            <PivotTable.Areas :class="styles.areas">
                <AreaZone v-for="area in AREAS" :key="area" :area="area" />
            </PivotTable.Areas>
            <div :class="styles.tableCell">
                <PivotTable.Table aria-label="Sales" :class="styles.table">
                    <PivotTable.Head>
                        <PivotTable.Cols v-slot="{ rowIndex }"><TableRow :row-index="rowIndex" /></PivotTable.Cols>
                    </PivotTable.Head>
                    <PivotTable.Body>
                        <PivotTable.Rows v-slot="{ row }"><TableRow :row-index="row.rowIndex" /></PivotTable.Rows>
                    </PivotTable.Body>
                </PivotTable.Table>
            </div>
        </div>
        <DragPreview v-slot="{ field }" :class="styles.preview"><FieldChip :field="field" /></DragPreview>
        <p role="status" :class="styles.srOnly">{{ message }}</p>
    </PivotTable.Root>
</template>
