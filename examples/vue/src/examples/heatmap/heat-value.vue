<script setup lang="ts">
import { type CellState, usePivotTableState } from "@fragiola/pivot-table-vue";
import { computed, inject, ref } from "vue";
import { formatValue } from "../_kit/format";
import { SCOPE } from "./scope";
import * as styles from "./styles";

// A cell's value over its heat. It reads the scale itself, so a change of scope (the injected
// ref) renders the cells again; a total reads none.
const props = defineProps<{ state: CellState }>();
const scope = inject(SCOPE, ref("all" as const));

// the scale is a selection of the model: a change of it renders the cell again; a total's none
const scale = usePivotTableState((model) => {
    const { state } = props;
    if (state.subtotal || state.total || state.valueId === null) return null;
    return model.get("value-scale-by", {
        valueId: state.valueId,
        scope: scope.value,
        ...(scope.value === "row" && { key: [...state.rowKey] }),
        ...(scope.value === "col" && { key: [...state.colKey] }),
    });
});
const text = computed(() => formatValue(props.state.value, "integer"));
const heat = computed(() => {
    const { value } = props.state;
    if (!scale.value || typeof value !== "number") return null;
    const { min, max } = scale.value;
    return min === null || max === null || max === min
        ? 1
        : (value - min) / (max - min);
});
</script>

<template>
    <template v-if="heat === null">{{ text }}</template>
    <template v-else>
        <span aria-hidden="true" :data-heat="heat.toFixed(2)" :class="styles.heat" :style="{ '--heat': heat }" />
        <span :class="styles.heatValue">{{ text }}</span>
    </template>
</template>
