<script setup lang="ts">
import {
    type HeaderGridCell,
    type KeyPath,
    type LineKind,
    PivotTable,
    useHeaderCell,
    usePivotTableState,
} from "@fragiola/pivot-table-vue";
import { keyLabel, valueLabel } from "../_kit/fields";
import GroupToggle from "./group-toggle.vue";
import * as styles from "./styles";

// A header's label, after its collapse toggle when it is a group; its indentation reads its state.
const props = defineProps<{ cell: HeaderGridCell }>();
const { state } = useHeaderCell(() => props.cell);

/** A derived key's words: a bin as its range of units, a quarter as `Q2`. */
function derivedLabel(field: string | undefined, value: KeyPath[number]) {
    if (field === "size" && typeof value === "number") {
        return `${value + 1}–${value + 10} units`;
    }
    return keyLabel(field === "orderQuarter" ? "quarter" : field, value);
}

/** A header's label by the derived fields' words, or the words for a total or a subtotal. */
function derivedHeaderLabel(
    header: { key: KeyPath; kind: LineKind | "value" },
    fields: readonly string[],
) {
    if (header.kind === "total") return "Total";
    const last = derivedLabel(
        fields[header.key.length - 1],
        header.key.at(-1) ?? null,
    );
    return header.kind === "subtotal" ? `${last} total` : last;
}

// the label is a selection of the model: it changes only when the words do
const label = usePivotTableState((model) => {
    const config = model.get("pivot-table-json");
    const value = config.values.find((each) => each.id === state.value.valueId);
    return state.value.kind === "value" && value
        ? valueLabel(value)
        : derivedHeaderLabel(state.value, config[state.value.axis]);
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
