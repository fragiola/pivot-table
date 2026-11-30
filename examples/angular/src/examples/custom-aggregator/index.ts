import { ChangeDetectionStrategy, Component } from "@angular/core";
import {
    builtInAggregators,
    defineAggregator,
    PIVOT_TABLE,
    type PivotTableDocumentJson,
} from "@fragiola/pivot-table-angular";
import { median } from "@fragiola/pivot-table-angular/aggregators/stats";
import { SALES_FIELDS } from "../_kit/fields";
import { SALES } from "../_kit/sales";
import * as styles from "./styles";
import { TableRow } from "./table-row";

// An aggregator is a plain spec (`defineAggregator`): an accumulator made per cell (`init`), fed
// each of the cell's records (`push`), read once (`value`). This one is the share of orders worth
// more than a threshold, an option of the value (`options: { over: 1000 }`); its kind, `ratio`,
// tells the app to read it as a percentage. `median` comes from `/aggregators/stats`.
const bigOrders = defineAggregator<{ over: number; big: number; all: number }>({
    id: "bigOrders",
    inputs: 1,
    kind: "ratio",
    // the options are read once, when the accumulator is made
    init: (options) => ({
        over: typeof options.over === "number" ? options.over : 1000,
        big: 0,
        all: 0,
    }),
    push(acc, value) {
        if (typeof value !== "number") return acc;
        acc.all += 1;
        if (value > acc.over) acc.big += 1;
        return acc;
    },
    value: (acc) => (acc.all === 0 ? null : acc.big / acc.all),
});

const AGGREGATORS = [...builtInAggregators, median, bigOrders];

const CONFIG: PivotTableDocumentJson = {
    version: 1,
    rows: ["category"],
    cols: [],
    values: [
        { id: "revenue", aggregator: "sum", fields: ["revenue"] },
        { id: "median", aggregator: "median", fields: ["revenue"] },
        {
            id: "big",
            aggregator: "bigOrders",
            fields: ["revenue"],
            options: { over: 1000 },
        },
    ],
};

@Component({
    selector: "example-custom-aggregator",
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [PIVOT_TABLE, TableRow],
    template: `
        <div pivotTableRoot [defaultConfig]="config" [records]="sales" [fields]="fields"
            [aggregators]="aggregators" [class]="styles.root">
            <div [class]="styles.frame">
                <table pivotTableTable aria-label="Revenue, median order and share of big orders by category"
                    [class]="styles.table">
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
export default class CustomAggregator {
    protected readonly styles = styles;
    protected readonly config = CONFIG;
    protected readonly sales = SALES;
    protected readonly fields = SALES_FIELDS;
    protected readonly aggregators = AGGREGATORS;
}
