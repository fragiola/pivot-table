import { ChangeDetectionStrategy, Component } from "@angular/core";
import {
    PIVOT_TABLE,
    type PivotTableDocumentJson,
} from "@fragiola/pivot-table-angular";
import { SALES_FIELDS } from "../_kit/fields";
import { SALES } from "../_kit/sales";
import { RowLayout } from "./row-layout";
import * as styles from "./styles";
import { TableRow } from "./table-row";

// Two row layouts over the same configuration (`layout.set`). Compact: one header column, a tree
// whose groups expand and collapse with the arrows (a treegrid). Tabular: one header column per
// row field, each group's header spanning its rows (a grid), with its subtotal row below it.
const CONFIG: PivotTableDocumentJson = {
    version: 1,
    rows: ["region", "country", "channel"],
    cols: ["year"],
    values: [{ id: "revenue", aggregator: "sum", fields: ["revenue"] }],
    rowLayout: "tabular",
    collapsed: { rows: [["East"], ["South"], ["West"]], cols: [] },
};

@Component({
    selector: "example-tabular-layout",
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [PIVOT_TABLE, RowLayout, TableRow],
    template: `
        <div pivotTableRoot [defaultConfig]="config" [records]="sales" [fields]="fields" [class]="styles.root">
            <row-layout [initial]="config.rowLayout ?? 'compact'" />
            <div [class]="styles.frame">
                <table pivotTableTable aria-label="Revenue by region, country, channel and year" [class]="styles.table">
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
export default class TabularLayout {
    protected readonly styles = styles;
    protected readonly config = CONFIG;
    protected readonly sales = SALES;
    protected readonly fields = SALES_FIELDS;
}
