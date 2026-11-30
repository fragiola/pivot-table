import { ChangeDetectionStrategy, Component } from "@angular/core";
import {
    PIVOT_TABLE,
    type PivotTableDocumentJson,
} from "@fragiola/pivot-table-angular";
import { SALES_FIELDS } from "../_kit/fields";
import { SALES } from "../_kit/sales";
import * as styles from "./styles";
import { TableRow } from "./table-row";

// A pivot table you assemble yourself: the root over the records and a configuration, the table,
// its head rows and body rows, and in each row its corner, headers and cells. The package renders
// no text and formats nothing: a header's label and a cell's number are yours (`_kit/fields.ts`,
// `_kit/format.ts`, with `Intl`). The rows are a treegrid: each region collapses, from its toggle
// or with Enter, Space or the arrows on its header.
const CONFIG: PivotTableDocumentJson = {
    version: 1,
    rows: ["region", "country"],
    cols: ["year"],
    values: [{ id: "revenue", aggregator: "sum", fields: ["revenue"] }],
};

@Component({
    selector: "example-basic",
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [PIVOT_TABLE, TableRow],
    template: `
        <div pivotTableRoot [defaultConfig]="config" [records]="sales" [fields]="fields" [class]="styles.root">
            <div [class]="styles.frame" data-testid="table-frame">
                <table pivotTableTable aria-label="Revenue by region and year" [class]="styles.table">
                    <!-- each row is a component of its own (table-row.ts), and so is each cell: a
                         change renders only the rows and cells it changed -->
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
export default class Basic {
    protected readonly styles = styles;
    protected readonly config = CONFIG;
    protected readonly sales = SALES;
    protected readonly fields = SALES_FIELDS;
}
