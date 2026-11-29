<script setup lang="ts">
import {
    type Announcement,
    createPivotTableModel,
    PivotTable,
    type PivotTableDocumentJson,
} from "@fragiola/pivot-table-vue";
import { ref } from "vue";
import { Kbd, KbdGroup } from "#/components/ui/kbd";
import { announcementText } from "../_kit/announce";
import { SALES_FIELDS } from "../_kit/fields";
import { SALES } from "../_kit/sales";
import * as styles from "./styles";
import TableRow from "./table-row.vue";

// The keyboard, the package's: one tab stop for the whole table, and a roving focus over every
// header and cell. A spanned header is one stop, and leaving it keeps the row or column the focus
// came from. Groups collapse on either axis with Enter or Space on their header; in the compact
// row tree, the arrows expand, collapse and walk the tree. What changed is announced as data
// (`@announce`), and said in the app's words in a live region.
const CONFIG: PivotTableDocumentJson = {
    version: 1,
    rows: ["region", "country"],
    cols: ["year", "quarter"],
    values: [{ id: "units", aggregator: "sum", fields: ["units"] }],
    collapsed: { rows: [], cols: [[2023], [2024]] },
};

const KEYS: readonly { keys: readonly string[]; action: string }[] = [
    { keys: ["←", "→", "↑", "↓"], action: "Move between headers and cells" },
    { keys: ["Enter"], action: "Collapse or expand a group" },
    { keys: ["→"], action: "On a row group: expand it, then go in" },
    { keys: ["←"], action: "On a row: collapse it, or go to its group" },
    { keys: ["Home", "End"], action: "First or last of the row" },
    { keys: ["Ctrl", "Home"], action: "First header of the table" },
    { keys: ["Page Down"], action: "Down a page of rows" },
];

const model = createPivotTableModel(CONFIG, {
    records: SALES,
    fields: SALES_FIELDS,
});
const message = ref("");

function announce(announcement: Announcement) {
    const text = announcementText(announcement, model.get("pivot-table-json"));
    if (text) message.value = text;
}
</script>

<template>
    <PivotTable.Root :model="model" :class="styles.root" @announce="announce">
        <div :class="styles.layout">
            <div :class="styles.frame">
                <PivotTable.Table aria-label="Units by region, country, year and quarter" :class="styles.table">
                    <PivotTable.Head>
                        <PivotTable.Cols v-slot="{ rowIndex }"><TableRow :row-index="rowIndex" /></PivotTable.Cols>
                    </PivotTable.Head>
                    <PivotTable.Body>
                        <PivotTable.Rows v-slot="{ row }"><TableRow :row-index="row.rowIndex" /></PivotTable.Rows>
                    </PivotTable.Body>
                </PivotTable.Table>
            </div>
            <section aria-labelledby="keyboard-keys" :class="styles.keys">
                <h3 id="keyboard-keys" :class="styles.keysTitle">Keys</h3>
                <dl :class="styles.keyList">
                    <template v-for="{ keys, action } in KEYS" :key="action">
                        <dt :class="styles.keyName">
                            <KbdGroup>
                                <Kbd v-for="key in keys" :key="key">{{ key }}</Kbd>
                            </KbdGroup>
                        </dt>
                        <dd :class="styles.keyAction">{{ action }}</dd>
                    </template>
                </dl>
            </section>
        </div>
        <p role="status" data-testid="announcement" :class="styles.status">{{ message }}</p>
    </PivotTable.Root>
</template>
