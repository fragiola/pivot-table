<script setup lang="ts">
import {
    type CellState,
    type GridCell,
    PivotTable,
    usePivotTableState,
} from "@fragiola/pivot-table-vue";
import { formatValue, styleOf } from "../_kit/format";
import HeaderCell from "./header-cell.vue";
import * as styles from "./styles";

defineProps<{ cell: GridCell }>();
// the values, a selection of the model: a new aggregator or field shows at once
const values = usePivotTableState(
    (model) => model.get("pivot-table-json").values,
);

/** A cell's value in its value's style: money for revenue, a whole number for a count. */
function valueText(state: CellState) {
    const value = values.value.find((each) => each.id === state.valueId);
    return formatValue(state.value, styleOf(state.kind, value?.fields ?? []));
}
</script>

<template>
    <PivotTable.Corner v-if="cell.part === 'corner'" :class="styles.corner" />
    <HeaderCell v-else-if="cell.part === 'header-cell'" :cell="cell" />
    <PivotTable.Cell v-else :cell="cell" :class="styles.cell" v-slot="state">{{ valueText(state) }}</PivotTable.Cell>
</template>
