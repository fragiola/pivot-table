<script setup lang="ts">
import {
    useCell,
    usePivotTableState,
    type ValueGridCell,
} from "@fragiola/pivot-table-vue";
import { computed, inject } from "vue";
import { formatValue, styleOf } from "../_kit/format";
import { DRILL } from "./drill";
import * as styles from "./styles";

// A value cell on your own `td`: `useCell` gives its state and its props (its role, position and
// tab stop). A click or Enter opens its records; it says so with `aria-haspopup`.
const props = defineProps<{ cell: ValueGridCell }>();
const { state, props: cellProps } = useCell(() => props.cell);
const drill = inject(DRILL, () => {});
// the values, a selection of the model: a new aggregator or field shows at once
const values = usePivotTableState(
    (model) => model.get("pivot-table-json").values,
);
const text = computed(() => {
    const value = values.value.find((each) => each.id === state.value.valueId);
    return formatValue(
        state.value.value,
        styleOf(state.value.kind, value?.fields ?? []),
    );
});

function onKeydown(event: KeyboardEvent) {
    if (event.key !== "Enter") return;
    event.preventDefault();
    drill(state.value);
}
</script>

<template>
    <td v-bind="cellProps" :aria-haspopup="state.count > 0 ? 'dialog' : undefined" :class="styles.cell"
        @click="drill(state)" @keydown="onKeydown">{{ text }}</td>
</template>
