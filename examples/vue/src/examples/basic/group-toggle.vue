<script setup lang="ts">
import {
    type HeaderCellState,
    useGroupToggle,
} from "@fragiola/pivot-table-vue";
import { ChevronRight } from "@lucide/vue";
import * as styles from "./styles";

// The group's collapse toggle: the composable wires `aria-expanded` and the click; the name is yours.
const props = defineProps<{ state: HeaderCellState; label: string }>();
const toggle = useGroupToggle(() => props.state);
</script>

<template>
    <button type="button" v-bind="toggle.props.value"
        :aria-label="`${toggle.state.value.collapsed ? 'Expand' : 'Collapse'} ${label}`" :class="styles.toggle">
        <ChevronRight aria-hidden="true" />
    </button>
</template>
