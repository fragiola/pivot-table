<script setup lang="ts">
import {
    type HeaderGridCell,
    PivotTable,
    useHeaderCell,
} from "@fragiola/pivot-table-vue";
import { computed } from "vue";
import { arabic } from "./arabic";
import GroupToggle from "./group-toggle.vue";
import * as styles from "./styles";

// A header's label in Arabic, after its collapse toggle when it is a group.
const props = defineProps<{ cell: HeaderGridCell }>();
const { state } = useHeaderCell(() => props.cell);
const label = computed(() =>
    state.value.kind === "total"
        ? "المجموع"
        : `${arabic(state.value.key.at(-1) ?? null)}${state.value.kind === "subtotal" ? " (المجموع)" : ""}`,
);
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
