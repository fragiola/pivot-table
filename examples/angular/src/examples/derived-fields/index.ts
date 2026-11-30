import { ChangeDetectionStrategy, Component } from "@angular/core";
import {
    type FieldConfig,
    PIVOT_TABLE,
    type PivotTableDocumentJson,
} from "@fragiola/pivot-table-angular";
import { bin, datePart } from "@fragiola/pivot-table-angular/derive";
import { SALES_FIELDS } from "../_kit/fields";
import { SALES } from "../_kit/sales";
import * as styles from "./styles";
import { TableRow } from "./table-row";

// Fields the records do not have, computed from the ones they do, once per record when the records
// are indexed (`derive` in the fields config): the order's year and quarter read from its date
// (`datePart`, in UTC), and its size, the units binned by tens (`bin`: a bin's lower bound, a
// number, so the bins sort as numbers). A derived field groups, filters and orders like any other.
const FIELDS: readonly FieldConfig[] = [
    ...SALES_FIELDS,
    { name: "orderYear", derive: datePart("date", "year") },
    { name: "orderQuarter", derive: datePart("date", "quarter") },
    { name: "size", derive: bin("units", 10) },
];

const CONFIG: PivotTableDocumentJson = {
    version: 1,
    rows: ["orderYear", "orderQuarter"],
    cols: ["size"],
    values: [{ id: "orders", aggregator: "count", fields: [] }],
    collapsed: { rows: [[2023], [2024]], cols: [] },
};

@Component({
    selector: "example-derived-fields",
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [PIVOT_TABLE, TableRow],
    template: `
        <div pivotTableRoot [defaultConfig]="config" [records]="sales" [fields]="fields" [class]="styles.root">
            <div [class]="styles.frame">
                <table pivotTableTable aria-label="Orders by order year, quarter and size" [class]="styles.table">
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
export default class DerivedFields {
    protected readonly styles = styles;
    protected readonly config = CONFIG;
    protected readonly sales = SALES;
    protected readonly fields = FIELDS;
}
