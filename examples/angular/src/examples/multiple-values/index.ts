import { ChangeDetectionStrategy, Component } from "@angular/core";
import {
    PIVOT_TABLE,
    type PivotTableDocumentJson,
} from "@fragiola/pivot-table-angular";
import { SALES_FIELDS } from "../_kit/fields";
import { SALES } from "../_kit/sales";
import * as styles from "./styles";
import { TableRow } from "./table-row";
import { ValuesAxis } from "./values-axis";

// Several values side by side: revenue, units and the average order, each with its own
// aggregator. With two values or more, the values make a header level of their own, on the
// columns or on the rows (`values.set-axis`); each value's cells read in its own style.
const CONFIG: PivotTableDocumentJson = {
    version: 1,
    rows: ["category"],
    cols: ["year"],
    values: [
        { id: "revenue", aggregator: "sum", fields: ["revenue"] },
        { id: "units", aggregator: "sum", fields: ["units"] },
        { id: "average", aggregator: "average", fields: ["revenue"] },
    ],
    valuesAxis: "cols",
};

@Component({
    selector: "example-multiple-values",
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [PIVOT_TABLE, TableRow, ValuesAxis],
    template: `
        <div pivotTableRoot [defaultConfig]="config" [records]="sales" [fields]="fields" [class]="styles.root">
            <values-axis [initial]="config.valuesAxis ?? 'cols'" />
            <div [class]="styles.frame">
                <table pivotTableTable aria-label="Revenue, units and average order by category and year" [class]="styles.table">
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
export default class MultipleValues {
    protected readonly styles = styles;
    protected readonly config = CONFIG;
    protected readonly sales = SALES;
    protected readonly fields = SALES_FIELDS;
}
