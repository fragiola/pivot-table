<script setup lang="ts">
import {
    type CellState,
    type GridCell,
    PivotTable,
} from "@fragiola/pivot-table-vue";
import { numberFormat } from "../_kit/format";
import { LOCALE } from "./arabic";
import HeaderCell from "./header-cell.vue";
import * as styles from "./styles";

defineProps<{ cell: GridCell }>();

/** A cell's value in Arabic digits. */
const valueText = (state: CellState) =>
    typeof state.value === "number"
        ? numberFormat("integer", LOCALE).format(state.value)
        : "";
</script>

<template>
    <PivotTable.Corner v-if="cell.part === 'corner'" :class="styles.corner" />
    <HeaderCell v-else-if="cell.part === 'header-cell'" :cell="cell" />
    <PivotTable.Cell v-else :cell="cell" :class="styles.cell" v-slot="state">{{ valueText(state) }}</PivotTable.Cell>
</template>
