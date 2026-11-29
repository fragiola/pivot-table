<script setup lang="ts">
import { PivotTable } from "@fragiola/pivot-table-vue";
import TableCell from "./table-cell.vue";

defineProps<{ rowIndex: number }>();
</script>

<template>
    <PivotTable.Row :row-index="rowIndex" v-slot="{ cell }"><TableCell :cell="cell" /></PivotTable.Row>
</template>
