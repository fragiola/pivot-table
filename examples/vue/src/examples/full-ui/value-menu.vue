<script setup lang="ts">
import { useValueControls } from "@fragiola/pivot-table-vue";
import { ChevronDown, Sigma, Trash } from "@lucide/vue";
import { computed } from "vue";
import { Clickable } from "#/components/atoms/clickable";
import { Popover } from "#/components/ui/popover";
import { Select } from "#/components/ui/select";
import { aggregatorLabel, fieldLabel, valueLabel } from "../_kit/fields";
import * as styles from "./styles";

// A value's chip: its label ("Sum of Revenue") opens a popover with its aggregator and the fields
// it reads, as selects, and its remove button.
const props = defineProps<{ valueId: string }>();
const { state, setAggregator, setFields, remove } = useValueControls(
    () => props.valueId,
);
const inputs = computed(() => state.value.aggregator?.inputs ?? 0);
const label = computed(() =>
    state.value.value ? valueLabel(state.value.value) : "",
);
const aggregatorItems = computed(() =>
    state.value.aggregators.map((each) => ({
        value: each.id,
        label: aggregatorLabel(each.id),
    })),
);
const fieldItems = computed(() =>
    state.value.fields.map((each) => ({
        value: each.name,
        label: fieldLabel(each.name),
    })),
);

/** A field select's name: `Field`, or `Field 1`, `Field 2` for an aggregator of two. */
function fieldName(input: number) {
    return inputs.value > 1 ? `Field ${input}` : "Field";
}

function setAggregatorTo(next: unknown) {
    if (next) setAggregator(String(next));
}

function setField(input: number, next: unknown) {
    const value = state.value.value;
    if (!next || !value) return;
    const fields = [...value.fields];
    fields[input] = String(next);
    setFields(fields);
}
</script>

<template>
    <Popover.Root v-if="state.value">
        <Popover.Trigger :class="styles.valueTrigger">
            <Sigma aria-hidden="true" />
            <span :class="styles.label">{{ label }}</span>
            <ChevronDown aria-hidden="true" />
        </Popover.Trigger>
        <Popover.Content :class="styles.valueMenu">
            <Popover.Title :class="styles.menuTitle">{{ label }}</Popover.Title>
            <div :class="styles.valueField">
                <span aria-hidden="true" :class="styles.valueFieldLabel">Aggregator</span>
                <Select.Root :items="aggregatorItems" :model-value="state.value.aggregator"
                    @update:model-value="setAggregatorTo">
                    <Select.Trigger aria-label="Aggregator" :class="styles.select">
                        <Select.Value />
                    </Select.Trigger>
                    <Select.Content>
                        <Select.Item v-for="each in state.aggregators" :key="each.id" :value="each.id">{{ aggregatorLabel(each.id) }}</Select.Item>
                    </Select.Content>
                </Select.Root>
            </div>
            <!-- one select per input, in order -->
            <div v-for="input in inputs" :key="input" :class="styles.valueField">
                <span aria-hidden="true" :class="styles.valueFieldLabel">{{ fieldName(input) }}</span>
                <Select.Root :items="fieldItems" :model-value="state.value.fields[input - 1] ?? null"
                    @update:model-value="(next: unknown) => setField(input - 1, next)">
                    <Select.Trigger :aria-label="fieldName(input)" :class="styles.select">
                        <Select.Value />
                    </Select.Trigger>
                    <Select.Content>
                        <Select.Item v-for="each in state.fields" :key="each.name" :value="each.name">{{ fieldLabel(each.name) }}</Select.Item>
                    </Select.Content>
                </Select.Root>
            </div>
            <Clickable.Button variant="outline" size="sm" :class="styles.remove" @click="remove">
                <Trash aria-hidden="true" />
                Remove value
            </Clickable.Button>
        </Popover.Content>
    </Popover.Root>
</template>
