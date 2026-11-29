<script setup lang="ts">
import { type Axis, usePivotTable } from "@fragiola/pivot-table-vue";
import { ref } from "vue";
import { SegmentedControl } from "#/components/ui/segmented-control";

// Where the values go: a header level of the columns, or of the rows.
const props = defineProps<{ initial: Axis }>();
const { model } = usePivotTable();
const axis = ref<Axis>(props.initial);

const AXES = [
    { value: "cols", label: "Across" },
    { value: "rows", label: "Down" },
] as const;

function setAxis(value: unknown) {
    if (value !== "rows" && value !== "cols") return;
    if (model.run("values.set-axis", { axis: value }).ok) axis.value = value;
}
</script>

<template>
    <SegmentedControl.Root aria-label="Values" :model-value="axis" @update:model-value="setAxis">
        <SegmentedControl.Item v-for="each in AXES" :key="each.value" :value="each.value">
            <SegmentedControl.ItemText>{{ each.label }}</SegmentedControl.ItemText>
        </SegmentedControl.Item>
    </SegmentedControl.Root>
</template>
