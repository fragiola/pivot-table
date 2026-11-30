import { ChangeDetectionStrategy, Component } from "@angular/core";
import {
    type FieldConfig,
    PIVOT_TABLE,
    type PivotTableDocumentJson,
} from "@fragiola/pivot-table-angular";
import { SALES_FIELDS } from "../_kit/fields";
import { SALES } from "../_kit/sales";
import { OrderButton } from "./order-button";
import * as styles from "./styles";
import { TableRow } from "./table-row";

// Two kinds of order. By key: the months in the order of a fiscal year that starts in April, an
// explicit order of the field (`fields: [{ name: "month", order: [...] }]`); the years in natural
// order, newest first. By value: the months ranked by their revenue total. `injectOrderControl`
// gives each button its state and its `order.set`.
const FISCAL_MONTHS = [4, 5, 6, 7, 8, 9, 10, 11, 12, 1, 2, 3];

const FIELDS: readonly FieldConfig[] = SALES_FIELDS.map((field) =>
    field.name === "month" ? { ...field, order: FISCAL_MONTHS } : field,
);

const CONFIG: PivotTableDocumentJson = {
    version: 1,
    rows: ["month"],
    cols: ["year"],
    values: [{ id: "revenue", aggregator: "sum", fields: ["revenue"] }],
    order: {
        rows: { by: "key", direction: "asc" },
        cols: { by: "key", direction: "desc" },
    },
};

@Component({
    selector: "example-sorting-and-orders",
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [PIVOT_TABLE, OrderButton, TableRow],
    template: `
        <div pivotTableRoot [defaultConfig]="config" [records]="sales" [fields]="fields" [class]="styles.root">
            <fieldset [class]="styles.toolbar" aria-label="Order the months">
                <order-button label="Fiscal year" />
                <order-button label="Revenue" valueId="revenue" />
            </fieldset>
            <div [class]="styles.frame">
                <table pivotTableTable aria-label="Revenue by month and year" [class]="styles.table">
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
export default class SortingAndOrders {
    protected readonly styles = styles;
    protected readonly config = CONFIG;
    protected readonly sales = SALES;
    protected readonly fields = FIELDS;
}
