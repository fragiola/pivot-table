<script setup lang="ts">
import { useValueControls } from "@fragiola/pivot-table-vue";
import { X } from "@lucide/vue";
import { computed } from "vue";
import { Clickable } from "#/components/atoms/clickable";
import { Select } from "#/components/ui/select";
import { aggregatorLabel, fieldLabel } from "../_kit/fields";
import * as styles from "./styles";

// A value's aggregator and the fields it reads, as selects, and its remove button.
const props = defineProps<{ valueId: string }>();
const { state, setAggregator, setFields, remove } = useValueControls(
    () => props.valueId,
);
const inputs = computed(() => state.value.aggregator?.inputs ?? 0);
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
    <template v-if="state.value">
        <Select.Root :items="aggregatorItems" :model-value="state.value.aggregator"
            @update:model-value="setAggregatorTo">
            <Select.Trigger aria-label="Aggregator" :class="styles.select">
                <Select.Value />
            </Select.Trigger>
            <Select.Content>
                <Select.Item v-for="each in state.aggregators" :key="each.id" :value="each.id">{{ aggregatorLabel(each.id) }}</Select.Item>
            </Select.Content>
        </Select.Root>
        <!-- one select per input, in order -->
        <Select.Root v-for="input in inputs" :key="input" :items="fieldItems"
            :model-value="state.value.fields[input - 1] ?? null"
            @update:model-value="(next: unknown) => setField(input - 1, next)">
            <Select.Trigger :aria-label="inputs > 1 ? `Field ${input}` : 'Field'" :class="styles.select">
                <Select.Value />
            </Select.Trigger>
            <Select.Content>
                <Select.Item v-for="each in state.fields" :key="each.name" :value="each.name">{{ fieldLabel(each.name) }}</Select.Item>
            </Select.Content>
        </Select.Root>
        <Clickable.Button variant="icon" shape="square" size="sm" aria-label="Remove value" @click="remove">
            <X aria-hidden="true" />
        </Clickable.Button>
    </template>
</template>
