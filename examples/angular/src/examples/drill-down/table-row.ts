import { ChangeDetectionStrategy, Component } from "@angular/core";
import { PIVOT_TABLE } from "@fragiola/pivot-table-angular";
import { DrillCell } from "./drill-cell";
import { HeaderCell } from "./header-cell";
import * as styles from "./styles";

// A row's parts, on the row's `tr`: the corner, the headers and the cells, each header and cell a
// component of its own, so a cell renders again only when its own state changes.
@Component({
    selector: "[tableRow]",
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [PIVOT_TABLE, HeaderCell, DrillCell],
    template: `
        <ng-container *pivotTableRowCell="let cell">
            @if (cell.part === "corner") {
                <td pivotTableCorner [class]="styles.corner"></td>
            } @else if (cell.part === "header-cell") {
                <th [pivotTableHeaderCell]="cell" headerCell [class]="styles.header"></th>
            } @else {
                <td [pivotTableCell]="cell" drillCell [class]="styles.cell"></td>
            }
        </ng-container>
    `,
})
export class TableRow {
    protected readonly styles = styles;
}
