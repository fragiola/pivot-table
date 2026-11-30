import {
    ChangeDetectionStrategy,
    Component,
    inject,
    signal,
} from "@angular/core";
import {
    PIVOT_TABLE,
    type PivotTableDocumentJson,
} from "@fragiola/pivot-table-angular";
import { SEGMENTED_CONTROL } from "#/components/ui/segmented-control";
import { SALES_FIELDS } from "../_kit/fields";
import { SALES } from "../_kit/sales";
import { SCOPE, type Scope } from "./scope";
import * as styles from "./styles";
import { TableRow } from "./table-row";

// A heatmap is data, not a look: `value-scale-by` gives the smallest and largest value of the
// leaf cells (all of them, one row's or one column's), and each cell paints its place on that
// scale its own way, here a layer of the theme's heat colour. Totals stay plain.
const CONFIG: PivotTableDocumentJson = {
    version: 1,
    rows: ["product"],
    cols: ["month"],
    values: [{ id: "units", aggregator: "sum", fields: ["units"] }],
};

const SCOPES = [
    { value: "all", label: "Whole table" },
    { value: "row", label: "Each row" },
    { value: "col", label: "Each column" },
] as const;

@Component({
    selector: "example-heatmap",
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [PIVOT_TABLE, SEGMENTED_CONTROL, TableRow],
    // the cells read the scale through `SCOPE` (React's context)
    providers: [{ provide: SCOPE, useFactory: () => inject(Heatmap).scope }],
    template: `
        <div pivotTableRoot [defaultConfig]="config" [records]="sales" [fields]="fields" [class]="styles.root">
            <div [class]="styles.toolbar">
                <div kitSegmentedControl aria-label="Scale" [value]="scope()" (valueChange)="setScope($event)">
                    @for (each of scopes; track each.value) {
                        <button kitSegmentedControlItem [value]="each.value">
                            <span kitSegmentedControlItemText>{{ each.label }}</span>
                        </button>
                    }
                </div>
                <p [class]="styles.legend">
                    Fewer units
                    <span aria-hidden="true" [class]="styles.legendScale"></span>
                    More units
                </p>
            </div>
            <div [class]="styles.frame">
                <table pivotTableTable aria-label="Units by product and month" [class]="styles.table">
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
export default class Heatmap {
    protected readonly styles = styles;
    protected readonly config = CONFIG;
    protected readonly sales = SALES;
    protected readonly fields = SALES_FIELDS;
    protected readonly scopes = SCOPES;
    /** the scale the cells read: every cell's, their row's, or their column's */
    readonly scope = signal<Scope>("all");

    protected setScope(value: string | null) {
        const found = SCOPES.find((each) => each.value === value);
        if (found) this.scope.set(found.value);
    }
}
