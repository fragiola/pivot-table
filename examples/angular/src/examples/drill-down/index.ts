import {
    ChangeDetectionStrategy,
    Component,
    forwardRef,
    signal,
} from "@angular/core";
import {
    type CellState,
    createPivotTableModel,
    PIVOT_TABLE,
    type PivotTableDocumentJson,
} from "@fragiola/pivot-table-angular";
import { DIALOG } from "#/components/ui/dialog";
import { SALES_FIELDS } from "../_kit/fields";
import { SALES } from "../_kit/sales";
import { DRILL, type Drill } from "./drill";
import { Records } from "./records";
import * as styles from "./styles";
import { TableRow } from "./table-row";

// Drill-down: the records behind a cell. A click on a cell, or Enter on it, opens a dialog with its
// sales: `cell-records-by` gives them, from the cell's row and column keys (`[pivotTableCell]`'s
// state). The cells are your own `td`s (drill-cell.ts), so they take a click and a key.
const CONFIG: PivotTableDocumentJson = {
    version: 1,
    rows: ["category", "product"],
    cols: ["year"],
    values: [{ id: "revenue", aggregator: "sum", fields: ["revenue"] }],
    collapsed: { rows: [["Office"], ["Tech"]], cols: [] },
};

@Component({
    selector: "example-drill-down",
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [PIVOT_TABLE, DIALOG, Records, TableRow],
    providers: [{ provide: DRILL, useExisting: forwardRef(() => DrillDown) }],
    template: `
        <div [pivotTableRoot]="model" [class]="styles.root">
            <p [class]="styles.hint">Click a cell, or press Enter on it, to see its sales.</p>
            <div [class]="styles.frame">
                <table pivotTableTable aria-label="Revenue by category, product and year" [class]="styles.table">
                    <thead pivotTableHead>
                        <tr *pivotTableCols="let rowIndex" [pivotTableRow]="rowIndex" tableRow></tr>
                    </thead>
                    <tbody pivotTableBody>
                        <tr *pivotTableRows="let row" [pivotTableRow]="row.rowIndex" tableRow></tr>
                    </tbody>
                </table>
            </div>
            <ng-template kitDialog [(open)]="open">
                <div kitDialogBackdrop></div>
                <kit-dialog-content [class]="styles.dialog">
                    @if (shown(); as cell) {
                        <drill-records [model]="model" [cell]="cell" />
                    }
                </kit-dialog-content>
            </ng-template>
        </div>
    `,
})
export default class DrillDown implements Drill {
    protected readonly styles = styles;
    protected readonly model = createPivotTableModel(CONFIG, {
        records: SALES,
        fields: SALES_FIELDS,
    });
    /** the cell shown, kept while the dialog closes */
    protected readonly shown = signal<CellState | null>(null);
    protected readonly open = signal(false);

    drill(cell: CellState) {
        if (cell.count === 0) return;
        this.shown.set(cell);
        this.open.set(true);
    }
}
