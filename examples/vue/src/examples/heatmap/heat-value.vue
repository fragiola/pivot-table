<script setup lang="ts">
import { type CellState, usePivotTable } from "@fragiola/pivot-table-vue";
import { computed, inject, ref } from "vue";
import { formatValue } from "../_kit/format";
import { SCOPE } from "./scope";
import * as styles from "./styles";

// A cell's value over its heat. It reads the scale itself, so a change of scope (the injected
// ref) renders the cells again; a total reads none.
const props = defineProps<{ state: CellState }>();
const scope = inject(SCOPE, ref("all" as const));
const { model } = usePivotTable();

const text = computed(() => formatValue(props.state.value, "integer"));
const heat = computed(() => {
    const { state } = props;
    if (
        state.subtotal ||
        state.total ||
        state.valueId === null ||
        typeof state.value !== "number"
    ) {
        return null;
    }
    const { min, max } = model.get("value-scale-by", {
        valueId: state.valueId,
        scope: scope.value,
        ...(scope.value === "row" && { key: [...state.rowKey] }),
        ...(scope.value === "col" && { key: [...state.colKey] }),
    });
    return min === null || max === null || max === min
        ? 1
        : (state.value - min) / (max - min);
});
</script>

<template>
    <template v-if="heat === null">{{ text }}</template>
    <template v-else>
        <span aria-hidden="true" :data-heat="heat.toFixed(2)" :class="styles.heat" :style="{ '--heat': heat }" />
        <span :class="styles.heatValue">{{ text }}</span>
    </template>
</template>
