<script setup lang="ts">
import { type Axis, useOrderControl } from "@fragiola/pivot-table-vue";
import { ArrowDownAZ, ArrowUpZA } from "@lucide/vue";
import { computed } from "vue";
import { Clickable } from "#/components/atoms/clickable";
import { AREA_LABELS } from "../_kit/fields";
import * as styles from "./styles";

// An axis' key order, A to Z or Z to A: its name says the order now, a click turns it.
const props = defineProps<{ axis: Axis }>();
const { state, toggle } = useOrderControl(() => props.axis);
const descending = computed(() => state.value.direction === "desc");
</script>

<template>
    <Clickable.Button variant="icon" shape="square" size="sm"
        :aria-label="`Order ${AREA_LABELS[axis].toLowerCase()} ${descending ? 'Z to A' : 'A to Z'}`" :class="styles.order"
        @click="toggle">
        <ArrowUpZA v-if="descending" aria-hidden="true" :class="styles.orderIcon" />
        <ArrowDownAZ v-else aria-hidden="true" :class="styles.orderIcon" />
    </Clickable.Button>
</template>
