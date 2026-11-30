import {
    ChangeDetectionStrategy,
    Component,
    computed,
    signal,
} from "@angular/core";
import {
    PIVOT_TABLE,
    type PivotTableDocument,
    type PivotTableDocumentJson,
} from "@fragiola/pivot-table-angular";
import { LucideRotateCcw } from "@lucide/angular";
import { Button } from "#/components/atoms/clickable";
import { FIELD_PARTS } from "#/components/ui/field";
import { SELECT } from "#/components/ui/select";
import { fieldLabel, SALES_FIELDS } from "../_kit/fields";
import { forgetConfig, restoreConfig, saveConfig } from "../_kit/persist";
import { SALES } from "../_kit/sales";
import * as styles from "./styles";
import { TableRow } from "./table-row";

// A controlled pivot table: the app holds the configuration (`[config]`), hears every change the
// table makes to it (`(configChange)`: a group collapsed, an order) and changes it itself (the
// rows' field). It saves each one in this browser's storage and restores it on the next visit
// (`_kit/persist.ts`); Reset forgets it. Without saving, `[(config)]="config"` is the two-way form.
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

@Component({
    selector: "example-controlled-and-persistence",
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [
        PIVOT_TABLE,
        Button,
        FIELD_PARTS,
        SELECT,
        LucideRotateCcw,
        TableRow,
    ],
    template: `
        <div pivotTableRoot [config]="config()" (configChange)="change($event)" [records]="sales"
            [fields]="fields" [class]="styles.root">
            <div [class]="styles.toolbar">
                <div kitField>
                    <label kitFieldLabel>Rows by</label>
                    <ng-container kitSelect [items]="items" [value]="first()" (valueChange)="chooseRows($event)">
                        <button kitSelectTrigger [class]="styles.select"><span kitSelectValue></span></button>
                        <kit-select-content>
                            @for (item of items; track item.value) {
                                <div kitSelectItem [value]="item.value">{{ item.label }}</div>
                            }
                        </kit-select-content>
                    </ng-container>
                </div>
                <button kitButton variant="ghost" size="sm" (click)="resetConfig()">
                    <svg lucideRotateCcw aria-hidden="true"></svg>
                    Reset
                </button>
            </div>
            <p [class]="styles.status">
                Collapse a group or pick the rows: the change is saved in this
                browser, and comes back when you reload.
            </p>
            <div [class]="styles.frame">
                <table pivotTableTable aria-label="Revenue by the chosen rows and year" [class]="styles.table">
                    <thead pivotTableHead>
                        <tr *pivotTableCols="let rowIndex" [pivotTableRow]="rowIndex" tableRow></tr>
                    </thead>
                    <tbody pivotTableBody>
                        <tr *pivotTableRows="let row" [pivotTableRow]="row.rowIndex" tableRow></tr>
                    </tbody>
                </table>
            </div>
        </div>
    `,
})
export default class ControlledAndPersistence {
    protected readonly styles = styles;
    protected readonly sales = SALES;
    protected readonly fields = SALES_FIELDS;
    protected readonly items = ITEMS;
    protected readonly config = signal<Config>(restoreConfig(KEY) ?? DEFAULT);
    protected readonly first = computed(
        () => this.config().rows?.[0] ?? "region",
    );

    protected change(next: Config) {
        this.config.set(next);
        saveConfig(KEY, next);
    }

    protected chooseRows(field: string | null) {
        if (!field) return;
        const second = field === "region" ? ["country"] : ["product"];
        this.change({
            ...this.config(),
            rows: [field, ...second],
            collapsed: { rows: [], cols: [] },
        });
    }

    protected resetConfig() {
        forgetConfig(KEY);
        this.config.set(DEFAULT);
    }
}
