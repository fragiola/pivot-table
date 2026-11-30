<script setup lang="ts">
import { useFieldFilter } from "@fragiola/pivot-table-vue";
import { Funnel } from "@lucide/vue";
import { computed } from "vue";
import { Clickable } from "#/components/atoms/clickable";
import { Input } from "#/components/atoms/fields";
import { Checkbox } from "#/components/ui/checkbox";
import { Field } from "#/components/ui/field";
import { Popover } from "#/components/ui/popover";
import { fieldLabel, keyLabel } from "../_kit/fields";
import { numberFormat } from "../_kit/format";
import * as styles from "./styles";

// A field's filter menu: its values with their counts, kept or left out, a search, "only". The
// controls are Fragiola UI, wired by `useFieldFilter`, which gives their state and commands.
const props = defineProps<{ field: string }>();
const { state, toggle, only, clear, setSearch } = useFieldFilter(
    () => props.field,
);
const label = computed(() => fieldLabel(props.field));
</script>

<template>
    <Popover.Root>
        <Popover.Trigger as-child>
            <Clickable.Button variant="icon" shape="square" size="xs" :aria-label="`Filter ${label}`"
                :data-filtered="state.filtered ? '' : undefined" :class="styles.filterButton">
                <Funnel aria-hidden="true" :class="styles.filterIcon" />
            </Clickable.Button>
        </Popover.Trigger>
        <Popover.Content :class="styles.filter">
            <Popover.Title>{{ label }}</Popover.Title>
            <Input :aria-label="`Search ${label}`" placeholder="Search" :model-value="state.search"
                @update:model-value="setSearch" />
            <ul :class="styles.filterValues">
                <li v-for="{ value, count, included } in state.values" :key="String(value)" :class="styles.filterValue">
                    <Field.ChoiceRoot>
                        <Checkbox.Root :checked="included" @checked-change="() => toggle(value)">
                            <Checkbox.Indicator />
                        </Checkbox.Root>
                        <Field.Label>
                            {{ keyLabel(field, value) }}
                            <span :class="styles.count">{{ numberFormat("integer").format(count) }}</span>
                        </Field.Label>
                    </Field.ChoiceRoot>
                    <Clickable.Button variant="ghost" size="xs" :aria-label="`Only ${keyLabel(field, value)}`"
                        @click="only(value)">Only</Clickable.Button>
                </li>
            </ul>
            <Clickable.Button variant="outline" size="sm" :disabled="!state.filtered" @click="clear">
                Show every {{ label.toLowerCase() }}
            </Clickable.Button>
        </Popover.Content>
    </Popover.Root>
</template>
