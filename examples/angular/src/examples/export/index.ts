import {
    ChangeDetectionStrategy,
    Component,
    DestroyRef,
    inject,
    signal,
} from "@angular/core";
import {
    createPivotTableModel,
    PIVOT_TABLE,
    type PivotTableDocumentJson,
    type PivotTableModel,
} from "@fragiola/pivot-table-angular";
import {
    type ExportItem,
    textOf,
    toCsv,
    toTsv,
} from "@fragiola/pivot-table-angular/export";
import { LucideClipboardCopy, LucideDownload } from "@lucide/angular";
import { Button } from "#/components/atoms/clickable";
import { headerLabel, SALES_FIELDS, valueLabel } from "../_kit/fields";
import { SALES } from "../_kit/sales";
import { download } from "./download";
import * as styles from "./styles";
import { TableRow } from "./table-row";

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

@Component({
    selector: "example-export",
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [
        PIVOT_TABLE,
        Button,
        LucideClipboardCopy,
        LucideDownload,
        TableRow,
    ],
    template: `
        <div [pivotTableRoot]="model" [class]="styles.root">
            <div [class]="styles.toolbar">
                <button kitButton variant="outline" size="sm" (click)="download(csv(), 'revenue.csv', 'text/csv')">
                    <svg lucideDownload aria-hidden="true"></svg>
                    Download CSV
                </button>
                <button kitButton variant="outline" size="sm"
                    (click)="download(tsv(), 'revenue.tsv', 'text/tab-separated-values')">
                    <svg lucideDownload aria-hidden="true"></svg>
                    Download TSV
                </button>
                <button kitButton variant="outline" size="sm" (click)="copy()">
                    <svg lucideClipboardCopy aria-hidden="true"></svg>
                    Copy for a spreadsheet
                </button>
            </div>
            <p role="status" [class]="styles.status">{{ status() }}</p>
            <div [class]="styles.frame">
                <table pivotTableTable aria-label="Revenue by region and year" [class]="styles.table">
                    <thead pivotTableHead>
                        <tr *pivotTableCols="let rowIndex" [pivotTableRow]="rowIndex" tableRow></tr>
                    </thead>
                    <tbody pivotTableBody>
                        <tr *pivotTableRows="let row" [pivotTableRow]="row.rowIndex" tableRow></tr>
                    </tbody>
                </table>
            </div>
            <figure [class]="styles.figure">
                <figcaption [class]="styles.status">The CSV, as downloaded</figcaption>
                <pre data-testid="csv" [class]="styles.preview">{{ csv() }}</pre>
            </figure>
        </div>
    `,
})
export default class Export {
    protected readonly styles = styles;
    protected readonly download = download;
    protected readonly model = createPivotTableModel(CONFIG, {
        records: SALES,
        fields: SALES_FIELDS,
    });
    /** the CSV, written again after every change of the table */
    protected readonly csv = signal(this.csvOf());
    protected readonly status = signal("");

    constructor() {
        inject(DestroyRef).onDestroy(
            this.model.subscribe(() => this.csv.set(this.csvOf())),
        );
    }

    private csvOf() {
        return toCsv(this.model.get("table"), {
            format: formatFor(this.model),
            guardFormulas: true,
        });
    }

    protected tsv() {
        return toTsv(this.model.get("table"), {
            format: formatFor(this.model),
            guardFormulas: true,
        });
    }

    protected copy() {
        navigator.clipboard.writeText(this.tsv()).then(
            () => this.status.set("Copied: paste it into a spreadsheet."),
            () => this.status.set("The clipboard is not available here."),
        );
    }
}
