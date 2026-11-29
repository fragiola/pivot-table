<script setup lang="ts">
import { useOrderControl } from "@fragiola/pivot-table-vue";
import { ArrowDownWideNarrow, ArrowUpNarrowWide } from "@lucide/vue";
import { Clickable } from "#/components/atoms/clickable";
import * as styles from "./styles";

// Orders the rows its way (by key, or by a value's totals): pressed while they are, and pressed
// again it turns the direction.
const props = defineProps<{ label: string; valueId?: string }>();
const { state, toggle } = useOrderControl("rows", { valueId: props.valueId });
</script>

<template>
    <Clickable.Button variant="outline" size="sm" :aria-pressed="state.active" :class="styles.orderButton" @click="toggle">
        <template v-if="state.active">
            <ArrowDownWideNarrow v-if="state.direction === 'desc'" aria-hidden="true" />
            <ArrowUpNarrowWide v-else aria-hidden="true" />
        </template>
        {{ label }}{{ state.active ? (state.direction === "desc" ? ", descending" : ", ascending") : "" }}
    </Clickable.Button>
</template>
