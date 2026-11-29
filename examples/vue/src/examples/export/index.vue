<script setup lang="ts">
import {
    createPivotTableModel,
    PivotTable,
    type PivotTableDocumentJson,
    type PivotTableModel,
} from "@fragiola/pivot-table-vue";
import {
    type ExportItem,
    textOf,
    toCsv,
    toTsv,
} from "@fragiola/pivot-table-vue/export";
import { ClipboardCopy, Download } from "@lucide/vue";
import { onScopeDispose, ref, shallowRef } from "vue";
import { Clickable } from "#/components/atoms/clickable";
import { headerLabel, SALES_FIELDS, valueLabel } from "../_kit/fields";
import { SALES } from "../_kit/sales";
import { download } from "./download";
import * as styles from "./styles";
import TableRow from "./table-row.vue";

// The table as text: `toCsv` and `toTsv` (`/export`) write the computed table (`get("table")`) as
// it shows, its spanned headers in their first slot. Values are raw; `format` writes the labels
// (a key's words, a total, a value's name) and leaves the numbers as numbers, rounded, so a
// spreadsheet can sum them. The text is the app's to download, copy or send.
const CONFIG: PivotTableDocumentJson = {
    version: 1,
    rows: ["region"],
    cols: ["year"],
    values: [{ id: "revenue", aggregator: "sum", fields: ["revenue"] }],
};

/** The labels, and the numbers rounded to cents. */
function formatFor(model: PivotTableModel) {
    const config = model.get("pivot-table-json");
    return (value: Parameters<typeof textOf>[0], item: ExportItem) => {
        if (item.part === "cell") {
            return typeof value === "number"
                ? String(Math.round(value * 100) / 100)
                : textOf(value);
        }
        const found = config.values.find(
            (each) => each.id === item.header.valueId,
        );
        return item.header.kind === "value" && found
            ? valueLabel(found)
            : headerLabel(item.header, config[item.axis]);
    };
}

const model = createPivotTableModel(CONFIG, {
    records: SALES,
    fields: SALES_FIELDS,
});

const csvOf = () =>
    toCsv(model.get("table"), {
        format: formatFor(model),
        guardFormulas: true,
    });
const tsv = () =>
    toTsv(model.get("table"), {
        format: formatFor(model),
        guardFormulas: true,
    });

// the CSV, written again after every change of the table
const csv = shallowRef(csvOf());
onScopeDispose(
    model.subscribe(() => {
        csv.value = csvOf();
    }),
);
const status = ref("");

function copy() {
    navigator.clipboard.writeText(tsv()).then(
        () => {
            status.value = "Copied: paste it into a spreadsheet.";
        },
        () => {
            status.value = "The clipboard is not available here.";
        },
    );
}
</script>

<template>
    <PivotTable.Root :model="model" :class="styles.root">
        <div :class="styles.toolbar">
            <Clickable.Button variant="outline" size="sm" @click="download(csv, 'revenue.csv', 'text/csv')">
                <Download aria-hidden="true" />
                Download CSV
            </Clickable.Button>
            <Clickable.Button variant="outline" size="sm"
                @click="download(tsv(), 'revenue.tsv', 'text/tab-separated-values')">
                <Download aria-hidden="true" />
                Download TSV
            </Clickable.Button>
            <Clickable.Button variant="outline" size="sm" @click="copy">
                <ClipboardCopy aria-hidden="true" />
                Copy for a spreadsheet
            </Clickable.Button>
        </div>
        <p role="status" :class="styles.status">{{ status }}</p>
        <div :class="styles.frame">
            <PivotTable.Table aria-label="Revenue by region and year" :class="styles.table">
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
        <figure :class="styles.figure">
            <figcaption :class="styles.status">The CSV, as downloaded</figcaption>
            <pre data-testid="csv" :class="styles.preview">{{ csv }}</pre>
        </figure>
    </PivotTable.Root>
</template>
