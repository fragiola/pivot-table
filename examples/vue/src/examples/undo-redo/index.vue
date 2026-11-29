<script setup lang="ts">
import {
    createPivotTableModel,
    PivotTable,
    type PivotTableDocumentJson,
} from "@fragiola/pivot-table-vue";
import { Redo2, Undo2 } from "@lucide/vue";
import { onScopeDispose, shallowRef } from "vue";
import { Clickable } from "#/components/atoms/clickable";
import { Field } from "#/components/ui/field";
import { SegmentedControl } from "#/components/ui/segmented-control";
import { Switch } from "#/components/ui/switch";
import { SALES_FIELDS } from "../_kit/fields";
import { SALES } from "../_kit/sales";
import { UndoHistory } from "../_kit/undo";
import * as styles from "./styles";
import TableRow from "./table-row.vue";

// Undo and redo over the command bus, as app code (`_kit/undo.ts`): every change of the
// configuration is a step (a group collapsed, the layout, the subtotals), and undo puts the
// configuration before it back with `document.set`. The controls read the configuration from the
// model (a shallow ref told by `model.subscribe`), so an undo moves them too. Ctrl+Z and
// Ctrl+Shift+Z work in the table.
const CONFIG: PivotTableDocumentJson = {
    version: 1,
    rows: ["category", "product"],
    cols: ["year"],
    values: [{ id: "units", aggregator: "sum", fields: ["units"] }],
};

const LAYOUTS = [
    { value: "compact", label: "Compact" },
    { value: "tabular", label: "Tabular" },
] as const;

const model = createPivotTableModel(CONFIG, {
    records: SALES,
    fields: SALES_FIELDS,
});
const history = new UndoHistory(model);
onScopeDispose(history.dispose);

// shallow refs: the snapshots are frozen data, never made reactive
const steps = shallowRef(history.getSnapshot());
onScopeDispose(
    history.subscribe(() => {
        steps.value = history.getSnapshot();
    }),
);
const config = shallowRef(model.get("pivot-table-json"));
onScopeDispose(
    model.subscribe(() => {
        config.value = model.get("pivot-table-json");
    }),
);

function setLayout(value: unknown) {
    if (value === "compact" || value === "tabular") {
        model.run("layout.set", { rowLayout: value });
    }
}

function onKeyDown(event: KeyboardEvent) {
    if (!(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== "z") {
        return;
    }
    event.preventDefault();
    if (event.shiftKey) history.redo();
    else history.undo();
}
</script>

<template>
    <PivotTable.Root :model="model" :class="styles.root" @keydown="onKeyDown">
        <div :class="styles.toolbar">
            <Clickable.Button variant="outline" size="sm" :disabled="!steps.canUndo" @click="history.undo()">
                <Undo2 aria-hidden="true" />
                Undo
            </Clickable.Button>
            <Clickable.Button variant="outline" size="sm" :disabled="!steps.canRedo" @click="history.redo()">
                <Redo2 aria-hidden="true" />
                Redo
            </Clickable.Button>
            <SegmentedControl.Root aria-label="Row layout" :model-value="config.rowLayout"
                @update:model-value="setLayout">
                <SegmentedControl.Item v-for="each in LAYOUTS" :key="each.value" :value="each.value">
                    <SegmentedControl.ItemText>{{ each.label }}</SegmentedControl.ItemText>
                </SegmentedControl.Item>
            </SegmentedControl.Root>
            <Field.ChoiceRoot>
                <Switch.Root :checked="config.totals.subtotals"
                    @checked-change="(checked: boolean) => model.run('totals.set', { subtotals: checked })">
                    <Switch.Thumb />
                </Switch.Root>
                <Field.Label>Subtotals</Field.Label>
            </Field.ChoiceRoot>
        </div>
        <p role="status" data-testid="undo-steps" :class="styles.status">
            {{ steps.undoSteps.length === 0
                ? "Nothing to undo."
                : `${steps.undoSteps.length} ${steps.undoSteps.length === 1 ? "step" : "steps"} to undo.` }}
        </p>
        <div :class="styles.frame">
            <PivotTable.Table aria-label="Units by category, product and year" :class="styles.table">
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
