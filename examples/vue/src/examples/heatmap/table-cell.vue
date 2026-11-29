<script setup lang="ts">
import { type GridCell, PivotTable } from "@fragiola/pivot-table-vue";
import HeaderCell from "./header-cell.vue";
import HeatValue from "./heat-value.vue";
import * as styles from "./styles";

defineProps<{ cell: GridCell }>();
</script>

<template>
    <PivotTable.Corner v-if="cell.part === 'corner'" :class="styles.corner" />
    <HeaderCell v-else-if="cell.part === 'header-cell'" :cell="cell" />
    <PivotTable.Cell v-else :cell="cell" :class="styles.cell" v-slot="state"><HeatValue :state="state" /></PivotTable.Cell>
</template>
