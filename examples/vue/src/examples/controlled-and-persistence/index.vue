<script setup lang="ts">
import {
    PivotTable,
    type PivotTableDocument,
    type PivotTableDocumentJson,
} from "@fragiola/pivot-table-vue";
import { RotateCcw } from "@lucide/vue";
import { computed, shallowRef } from "vue";
import { Clickable } from "#/components/atoms/clickable";
import { Field } from "#/components/ui/field";
import { Select } from "#/components/ui/select";
import { fieldLabel, SALES_FIELDS } from "../_kit/fields";
import { forgetConfig, restoreConfig, saveConfig } from "../_kit/persist";
import { SALES } from "../_kit/sales";
import * as styles from "./styles";
import TableRow from "./table-row.vue";

// A controlled pivot table: the app holds the configuration (`v-model:config`), hears every change
// the table makes to it (`update:config`: a group collapsed, an order) and changes it itself (the
// rows' field). It saves each one in this browser's storage and restores it on the next visit
// (`_kit/persist.ts`); Reset forgets it.
const DEFAULT: PivotTableDocumentJson = {
    version: 1,
    rows: ["region", "country"],
    cols: ["year"],
    values: [{ id: "revenue", aggregator: "sum", fields: ["revenue"] }],
};

const KEY = "fragiola-pivot-table:controlled-and-persistence";

const ROW_FIELDS = ["region", "category", "channel"] as const;

const ITEMS = ROW_FIELDS.map((field) => ({
    value: field,
    label: fieldLabel(field),
}));

type Config = PivotTableDocumentJson | PivotTableDocument;

// a shallow ref: the document is frozen data, never made reactive
const config = shallowRef<Config>(restoreConfig(KEY) ?? DEFAULT);
const first = computed(() => config.value.rows?.[0] ?? "region");

function change(next: Config) {
    config.value = next;
    saveConfig(KEY, next);
}

function chooseRows(field: unknown) {
    if (typeof field !== "string" || !field) return;
    const second = field === "region" ? ["country"] : ["product"];
    change({
        ...config.value,
        rows: [field, ...second],
        collapsed: { rows: [], cols: [] },
    });
}

function resetConfig() {
    forgetConfig(KEY);
    config.value = DEFAULT;
}
</script>

<template>
    <PivotTable.Root :config="config" :records="SALES" :fields="SALES_FIELDS" :class="styles.root"
        @update:config="change">
        <div :class="styles.toolbar">
            <Field.Root>
                <Field.Label>Rows by</Field.Label>
                <Select.Root :items="ITEMS" :model-value="first" @update:model-value="chooseRows">
                    <Select.Trigger :class="styles.select">
                        <Select.Value />
                    </Select.Trigger>
                    <Select.Content>
                        <Select.Item v-for="field in ROW_FIELDS" :key="field" :value="field">{{ fieldLabel(field) }}</Select.Item>
                    </Select.Content>
                </Select.Root>
            </Field.Root>
            <Clickable.Button variant="ghost" size="sm" @click="resetConfig">
                <RotateCcw aria-hidden="true" />
                Reset
            </Clickable.Button>
        </div>
        <p :class="styles.status">
            Collapse a group or pick the rows: the change is saved in this
            browser, and comes back when you reload.
        </p>
        <div :class="styles.frame">
            <PivotTable.Table aria-label="Revenue by the chosen rows and year" :class="styles.table">
                <!-- the slots read only their scope: Vue keeps them the same, so a row renders
                     again only when it changed -->
                <PivotTable.Head>
                    <PivotTable.Cols v-slot="{ rowIndex }"><TableRow :row-index="rowIndex" /></PivotTable.Cols>
                </PivotTable.Head>
                <PivotTable.Body>
                    <PivotTable.Rows v-slot="{ row }"><TableRow :row-index="row.rowIndex" /></PivotTable.Rows>
                </PivotTable.Body>
            </PivotTable.Table>
        </div>
    </PivotTable.Root>
</template>
