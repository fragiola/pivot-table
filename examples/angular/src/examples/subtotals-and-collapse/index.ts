import { ChangeDetectionStrategy, Component } from "@angular/core";
import {
    PIVOT_TABLE,
    type PivotTableDocumentJson,
} from "@fragiola/pivot-table-angular";
import { SALES_FIELDS } from "../_kit/fields";
import { SALES } from "../_kit/sales";
import * as styles from "./styles";
import { TableControls } from "./table-controls";
import { TableRow } from "./table-row";

// Subtotals at every level and grand totals on both axes, each switched on or off
// (`totals.set`), and groups collapsed one by one (their toggles, Enter or Space on a header) or
// all at once (`groups.collapse-all`, `groups.expand-all`). Every level is aggregated once:
// switching a total or collapsing a group only changes which lines show.
const CONFIG: PivotTableDocumentJson = {
    version: 1,
    rows: ["category", "product"],
    cols: ["year", "quarter"],
    values: [{ id: "units", aggregator: "sum", fields: ["units"] }],
    collapsed: { rows: [], cols: [[2023], [2024]] },
};

@Component({
    selector: "example-subtotals-and-collapse",
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [PIVOT_TABLE, TableControls, TableRow],
    template: `
        <div pivotTableRoot [defaultConfig]="config" [records]="sales" [fields]="fields" [class]="styles.root">
            <table-controls />
            <div [class]="styles.frame">
                <table pivotTableTable aria-label="Units by category, product, year and quarter" [class]="styles.table">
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
export default class SubtotalsAndCollapse {
    protected readonly styles = styles;
    protected readonly config = CONFIG;
    protected readonly sales = SALES;
    protected readonly fields = SALES_FIELDS;
}
