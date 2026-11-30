<script setup lang="ts">
import {
    type HeaderGridCell,
    PivotTable,
    useHeaderCell,
    usePivotTableState,
} from "@fragiola/pivot-table-vue";
import { headerLabel, valueLabel } from "../_kit/fields";
import GroupToggle from "./group-toggle.vue";
import * as styles from "./styles";

/** The app's names for its own aggregator and its options. */
const LABELS: Readonly<Record<string, string>> = {
    median: "Median order",
    big: "Orders over $1,000",
};

// A header's label, after its collapse toggle when it is a group; its indentation reads its state.
const props = defineProps<{ cell: HeaderGridCell }>();
const { state } = useHeaderCell(() => props.cell);
// the label is a selection of the model: it changes only when the words do
const label = usePivotTableState((model) => {
    const config = model.get("pivot-table-json");
    const value = config.values.find((each) => each.id === state.value.valueId);
    return state.value.kind === "value" && value
        ? (LABELS[value.id] ?? valueLabel(value))
        : headerLabel(state.value, config[state.value.axis]);
});
</script>

<template>
    <PivotTable.HeaderCell :cell="cell" :class="styles.header" :style="styles.headerStyle(state)">
        <span :class="styles.headerContent">
            <GroupToggle v-if="state.group" :state="state" :label="label" />
            <span v-else-if="state.axis === 'rows'" :class="styles.toggleSpace" />
            {{ label }}
        </span>
    </PivotTable.HeaderCell>
</template>
