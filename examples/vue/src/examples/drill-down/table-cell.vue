<script setup lang="ts">
import { type GridCell, PivotTable } from "@fragiola/pivot-table-vue";
import DrillCell from "./drill-cell.vue";
import HeaderCell from "./header-cell.vue";
import * as styles from "./styles";

defineProps<{ cell: GridCell }>();
</script>

<template>
    <PivotTable.Corner v-if="cell.part === 'corner'" :class="styles.corner" />
    <HeaderCell v-else-if="cell.part === 'header-cell'" :cell="cell" />
    <DrillCell v-else :cell="cell" />
</template>
