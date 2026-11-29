<script setup lang="ts">
import type {
    CellState,
    KeyPath,
    PivotTableModel,
} from "@fragiola/pivot-table-vue";
import { computed } from "vue";
import { Clickable } from "#/components/atoms/clickable";
import { Dialog } from "#/components/ui/dialog";
import { keyLabel } from "../_kit/fields";
import { formatDate, formatValue } from "../_kit/format";
import type { Sale } from "../_kit/sales";
import * as styles from "./styles";

// The dialog's content: which cell, how many sales, and the first of them.
const props = defineProps<{ model: PivotTableModel; cell: CellState }>();

/** How many records the dialog lists. */
const SHOWN = 100;

/** A key's words: its parts' labels, or "every …" for a total. */
function keyWords(key: KeyPath, fields: readonly string[], every: string) {
    return key.length === 0
        ? every
        : key.map((part, level) => keyLabel(fields[level], part)).join(", ");
}

const records = computed(
    () =>
        props.model.get("cell-records-by", {
            rowKey: props.cell.rowKey,
            colKey: props.cell.colKey,
        }) as readonly Sale[],
);
const title = computed(() => {
    const config = props.model.get("pivot-table-json");
    return `${keyWords(props.cell.rowKey, config.rows, "Every category")} · ${keyWords(props.cell.colKey, config.cols, "every year")}`;
});
</script>

<template>
    <Dialog.Header>
        <Dialog.Title>{{ title }}</Dialog.Title>
        <Dialog.Description>
            {{ formatValue(records.length, "integer") }} sales, {{ formatValue(cell.value, "currency") }} in all.
        </Dialog.Description>
    </Dialog.Header>
    <Dialog.Body>
        <div :class="styles.recordsFrame">
            <table :class="styles.records">
                <thead>
                    <tr>
                        <th :class="styles.recordsHead">Date</th>
                        <th :class="styles.recordsHead">Country</th>
                        <th :class="styles.recordsHead">Product</th>
                        <th :class="styles.recordsHead">Units</th>
                        <th :class="styles.recordsHead">Revenue</th>
                    </tr>
                </thead>
                <tbody>
                    <!-- the records have no id: their index is their key -->
                    <tr v-for="(sale, index) in records.slice(0, SHOWN)" :key="index">
                        <td :class="styles.recordsCell">{{ formatDate(sale.date) }}</td>
                        <td :class="styles.recordsCell">{{ sale.country }}</td>
                        <td :class="styles.recordsCell">{{ sale.product }}</td>
                        <td :class="styles.recordsNumber">{{ formatValue(sale.units, "integer") }}</td>
                        <td :class="styles.recordsNumber">{{ formatValue(sale.revenue, "currency") }}</td>
                    </tr>
                </tbody>
            </table>
        </div>
        <p v-if="records.length > SHOWN" :class="styles.more">
            The first {{ SHOWN }} of {{ formatValue(records.length, "integer") }}.
        </p>
    </Dialog.Body>
    <Dialog.Footer>
        <Dialog.Close as-child>
            <Clickable.Button variant="outline">Close</Clickable.Button>
        </Dialog.Close>
    </Dialog.Footer>
</template>
