import { ChangeDetectionStrategy, Component } from "@angular/core";
import {
    PIVOT_TABLE,
    type PivotTableDocumentJson,
} from "@fragiola/pivot-table-angular";
import { SALES_FIELDS } from "../_kit/fields";
import { SALES } from "../_kit/sales";
import * as styles from "./styles";
import { TableRow } from "./table-row";

// Right to left, as an Arabic interface reads: `dir="rtl"` on the root, and nothing else to
// change in the package. The columns run from the right, the compact tree indents from the right,
// and the arrows follow the reading direction (Left moves on to the next column, Right goes back;
// on a row group, Left expands it and goes in). The words and the digits are the app's: Arabic
// labels, and `Intl.NumberFormat` in an Arabic locale (arabic.ts).
const CONFIG: PivotTableDocumentJson = {
    version: 1,
    rows: ["region", "category"],
    cols: ["year"],
    values: [{ id: "units", aggregator: "sum", fields: ["units"] }],
    collapsed: { rows: [["East"], ["South"], ["West"]], cols: [] },
};

@Component({
    selector: "example-rtl",
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [PIVOT_TABLE, TableRow],
    template: `
        <div pivotTableRoot [defaultConfig]="config" [records]="sales" [fields]="fields" dir="rtl" lang="ar"
            [class]="styles.root">
            <p [class]="styles.caption">الوحدات المباعة حسب المنطقة والفئة والسنة</p>
            <div [class]="styles.frame">
                <table pivotTableTable aria-label="الوحدات حسب المنطقة والسنة" [class]="styles.table">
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
export default class Rtl {
    protected readonly styles = styles;
    protected readonly config = CONFIG;
    protected readonly sales = SALES;
    protected readonly fields = SALES_FIELDS;
}
