<script setup lang="ts">
import { usePivotTable } from "@fragiola/pivot-table-vue";
import { ChevronsDownUp, ChevronsUpDown } from "@lucide/vue";
import { ref } from "vue";
import { Clickable } from "#/components/atoms/clickable";
import { Field } from "#/components/ui/field";
import { Switch } from "#/components/ui/switch";
import * as styles from "./styles";

// The totals' switches and the collapse buttons.
const { model } = usePivotTable();

const TOTALS = [
    { key: "subtotals", label: "Subtotals" },
    { key: "rows", label: "Total row" },
    { key: "cols", label: "Total column" },
] as const;

type TotalKey = (typeof TOTALS)[number]["key"];

const { subtotals, rows, cols } = model.get("pivot-table-json").totals;
const totals = ref({ subtotals, rows, cols });

function set(key: TotalKey, on: boolean) {
    const result = model.run("totals.set", { [key]: on });
    if (result.ok) totals.value = result.value;
}

function collapseAll() {
    model.run("groups.collapse-all", { axis: "rows" });
    model.run("groups.collapse-all", { axis: "cols" });
}

function expandAll() {
    model.run("groups.expand-all", { axis: "rows" });
    model.run("groups.expand-all", { axis: "cols" });
}
</script>

<template>
    <div :class="styles.toolbar">
        <Field.ChoiceRoot v-for="{ key, label } in TOTALS" :key="key">
            <Switch.Root :checked="totals[key]" @checked-change="(checked: boolean) => set(key, checked)">
                <Switch.Thumb />
            </Switch.Root>
            <Field.Label>{{ label }}</Field.Label>
        </Field.ChoiceRoot>
        <Clickable.Button variant="ghost" size="sm" @click="collapseAll">
            <ChevronsDownUp aria-hidden="true" />
            Collapse all
        </Clickable.Button>
        <Clickable.Button variant="ghost" size="sm" @click="expandAll">
            <ChevronsUpDown aria-hidden="true" />
            Expand all
        </Clickable.Button>
    </div>
</template>
