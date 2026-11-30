<script setup lang="ts">
import { usePivotTable, usePivotTableState } from "@fragiola/pivot-table-vue";
import { SegmentedControl } from "#/components/ui/segmented-control";

// The row layout: a column per row field, or one tree column.
const { model } = usePivotTable();
const layout = usePivotTableState(
    (model) => model.get("pivot-table-json").rowLayout,
);

const LAYOUTS = [
    { value: "tabular", label: "Tabular" },
    { value: "compact", label: "Compact" },
] as const;

function setLayout(value: unknown) {
    if (value !== "tabular" && value !== "compact") return;
    model.run("layout.set", { rowLayout: value });
}
</script>

<template>
    <SegmentedControl.Root aria-label="Row layout" :model-value="layout" @update:model-value="setLayout">
        <SegmentedControl.Item v-for="each in LAYOUTS" :key="each.value" :value="each.value">
            <SegmentedControl.ItemText>{{ each.label }}</SegmentedControl.ItemText>
        </SegmentedControl.Item>
    </SegmentedControl.Root>
</template>
