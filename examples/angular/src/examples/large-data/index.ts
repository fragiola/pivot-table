import { ChangeDetectionStrategy, Component } from "@angular/core";
import {
    PIVOT_TABLE,
    type PivotTableDocumentJson,
} from "@fragiola/pivot-table-angular";
import { virtualization } from "@fragiola/pivot-table-angular/virtualization";
import { SALES_FIELDS } from "../_kit/fields";
import { formatValue } from "../_kit/format";
import { generateSales } from "../_kit/sales";
import * as styles from "./styles";
import { TableRow } from "./table-row";

// 100,000 sales, four row levels and two column levels: about 1,200 rows of 16 columns, every
// level aggregated. The records are indexed once and grouped once; a collapse, an order or a new
// value never goes back over them. `virtualization()` renders only the rows and columns in view
// (and a few past each edge), with the head and the row headers sticky: scrolling renders the
// lines that come into view, nothing else.
const CONFIG: PivotTableDocumentJson = {
    version: 1,
    rows: ["region", "country", "product", "month"],
    cols: ["year", "quarter"],
    values: [{ id: "units", aggregator: "sum", fields: ["units"] }],
};

const FEATURES = [
    virtualization({ estimateRowSize: 34, estimateColSize: 96, overscan: 6 }),
];

const COUNT = 100_000;

@Component({
    selector: "example-large-data",
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [PIVOT_TABLE, TableRow],
    // the component's element takes no box: the layout fills the frame, the root scrolls in it
    host: { class: "contents" },
    template: `
        <div [class]="styles.layout">
            <p [class]="styles.caption">{{ count }} sales, grouped once.</p>
            <div pivotTableRoot [defaultConfig]="config" [records]="records" [fields]="fields"
                [features]="features" [class]="styles.root">
                <table pivotTableTable
                    aria-label="Units of 100,000 sales by region, country, product, month, year and quarter"
                    [class]="styles.table">
                    <!-- only the rows and cells in view are rendered: a scroll creates the ones
                         that come into view, each a component of its own -->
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
export default class LargeData {
    protected readonly styles = styles;
    protected readonly config = CONFIG;
    protected readonly fields = SALES_FIELDS;
    protected readonly features = FEATURES;
    protected readonly count = formatValue(COUNT, "integer");
    protected readonly records = generateSales(COUNT, 11);
}
