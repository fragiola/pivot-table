import { ChangeDetectionStrategy, Component } from "@angular/core";
import { PIVOT_TABLE } from "@fragiola/pivot-table-angular";
import { HeaderCell } from "./header-cell";
import * as styles from "./styles";
import { TableCell } from "./table-cell";

// A row's parts, on the row's `tr`: the corner, the headers and the cells, each header and cell a
// component of its own, so a cell renders again only when its own state changes.
@Component({
    selector: "[tableRow]",
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [PIVOT_TABLE, HeaderCell, TableCell],
    template: `
        <ng-container *pivotTableRowCell="let cell">
            @if (cell.part === "corner") {
                <td pivotTableCorner [class]="styles.corner"></td>
            } @else if (cell.part === "header-cell") {
                <th [pivotTableHeaderCell]="cell" headerCell [class]="styles.header"></th>
            } @else {
                <td [pivotTableCell]="cell" tableCell [class]="styles.cell"></td>
            }
        </ng-container>
    `,
})
export class TableRow {
    protected readonly styles = styles;
}
