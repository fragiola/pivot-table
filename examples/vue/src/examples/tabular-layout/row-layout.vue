<script setup lang="ts">
import { usePivotTable } from "@fragiola/pivot-table-vue";
import { ref } from "vue";
import { SegmentedControl } from "#/components/ui/segmented-control";

type RowLayout = "tabular" | "compact";

// The row layout: a column per row field, or one tree column.
const props = defineProps<{ initial: RowLayout }>();
const { model } = usePivotTable();
const layout = ref<RowLayout>(props.initial);

const LAYOUTS = [
    { value: "tabular", label: "Tabular" },
    { value: "compact", label: "Compact" },
] as const;

function setLayout(value: unknown) {
    if (value !== "tabular" && value !== "compact") return;
    if (model.run("layout.set", { rowLayout: value }).ok) layout.value = value;
}
</script>

<template>
    <SegmentedControl.Root aria-label="Row layout" :model-value="layout" @update:model-value="setLayout">
        <SegmentedControl.Item v-for="each in LAYOUTS" :key="each.value" :value="each.value">
            <SegmentedControl.ItemText>{{ each.label }}</SegmentedControl.ItemText>
        </SegmentedControl.Item>
    </SegmentedControl.Root>
</template>
