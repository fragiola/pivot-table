import {
    Directive,
    Injector,
    inject,
    runInInjectionContext,
    TemplateRef,
    ViewContainerRef,
} from "@angular/core";
import type { GridCell } from "@fragiola/pivot-table";
import { firstNodeOf, keyedViews } from "../utils/keyed-views";
import { createSpacers, place, type Spacers } from "../utils/spacer";
import { cellKeyOf, PivotTableRow } from "./row.directive";

/** The context of a `*pivotTableRowCell` template: `let cell`. */
export interface RowCellContext {
    /** a part of the row (`row-cells-by`): the corner, a header cell or a value cell */
    readonly $implicit: GridCell;
    readonly cell: GridCell;
}

/** Whether a part of a row is in the column window (a value cell or a column header). */
const inColumns = (cell: GridCell) =>
    cell.part === "cell" ||
    (cell.part === "header-cell" && cell.axis === "cols");

/**
 * The children function of a row (React's `Row` children): a template inside a `[pivotTableRow]`,
 * rendered for each part of the row, in order; render `[pivotTableCorner]` for the corner,
 * `[pivotTableHeaderCell]` for a header cell and `[pivotTableCell]` for a value cell:
 *
 * ```html
 * <ng-container *pivotTableRowCell="let cell">
 *     @if (cell.part === "corner") { <td pivotTableCorner></td> }
 *     @else if (cell.part === "header-cell") { <th [pivotTableHeaderCell]="cell">…</th> }
 *     @else { <td [pivotTableCell]="cell">…</td> }
 * </ng-container>
 * ```
 *
 * A part's view is kept while it stays in the row: a scroll creates only the parts that enter the
 * window, and a part a collapse moved refreshes its own view only.
 */
@Directive({ selector: "ng-template[pivotTableRowCell]" })
export class PivotTableRowCell {
    constructor() {
        const row = inject(PivotTableRow);
        const container = inject(ViewContainerRef);
        const injector = inject(Injector);
        const anchor = container.element.nativeElement as Comment;
        let spacers: Spacers | undefined;
        keyedViews<GridCell, RowCellContext>({
            container,
            template: inject<TemplateRef<RowCellContext>>(TemplateRef),
            items: () => row.cells().cells,
            keyOf: cellKeyOf,
            contextOf: (cell) => ({
                get $implicit() {
                    return cell();
                },
                get cell() {
                    return cell();
                },
            }),
            rendered: (views, cells) => {
                const parent = anchor.parentNode;
                if (!parent) return;
                if (!row.cells().virtual) {
                    spacers?.before.remove();
                    spacers?.after.remove();
                    return;
                }
                spacers ??= runInInjectionContext(injector, () =>
                    createSpacers(row.context, anchor.ownerDocument, "cols"),
                );
                // the columns' spacer goes before the first column header or cell, after the row
                // headers
                const first = views[cells.findIndex(inColumns)];
                place(
                    spacers.before,
                    parent,
                    (first && firstNodeOf(first)) ?? anchor,
                );
                place(spacers.after, parent, anchor.nextSibling);
            },
        });
    }

    static ngTemplateContextGuard(
        _directive: PivotTableRowCell,
        _context: unknown,
    ): _context is RowCellContext {
        return true;
    }
}
