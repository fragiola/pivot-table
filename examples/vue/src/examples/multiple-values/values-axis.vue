<script setup lang="ts">
import { usePivotTable, usePivotTableState } from "@fragiola/pivot-table-vue";
import { SegmentedControl } from "#/components/ui/segmented-control";

// Where the values go: a header level of the columns, or of the rows.
const { model } = usePivotTable();
const axis = usePivotTableState(
    (model) => model.get("pivot-table-json").valuesAxis,
);

const AXES = [
    { value: "cols", label: "Across" },
    { value: "rows", label: "Down" },
] as const;

function setAxis(value: unknown) {
    if (value !== "rows" && value !== "cols") return;
    model.run("values.set-axis", { axis: value });
}
</script>

<template>
    <SegmentedControl.Root aria-label="Values" :model-value="axis" @update:model-value="setAxis">
        <SegmentedControl.Item v-for="each in AXES" :key="each.value" :value="each.value">
            <SegmentedControl.ItemText>{{ each.label }}</SegmentedControl.ItemText>
        </SegmentedControl.Item>
    </SegmentedControl.Root>
</template>
