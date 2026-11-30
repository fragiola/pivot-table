import {
    Directive,
    Injector,
    inject,
    runInInjectionContext,
    TemplateRef,
    ViewContainerRef,
} from "@angular/core";
import type { VisibleLine } from "@fragiola/pivot-table";
import {
    injectContext,
    shareBy,
    view,
    windowOf,
} from "@fragiola/pivot-table-angular/internal";
import { firstNodeOf, keyedViews } from "../utils/keyed-views";
import { createSpacers, place, type Spacers } from "../utils/spacer";

/** A row of the body: its grid row index and the row line it shows. */
export interface BodyRow {
    readonly rowIndex: number;
    readonly line: VisibleLine;
}

/** The context of a `*pivotTableRows` template: `let row`. */
export interface RowsContext {
    readonly $implicit: BodyRow;
    readonly row: BodyRow;
}

/** What the rows show: the lines, and whether a window leaves some out. */
interface RowsView {
    readonly rows: readonly BodyRow[];
    readonly virtual: boolean;
}

/** A line's identity in the list (its view is kept while it stays visible). */
const keyOf = (line: VisibleLine) =>
    `${line.kind}:${line.path}:${line.valueId ?? ""}`;

/**
 * The body's rows (React's `Rows` children): a template inside a `[pivotTableBody]`, rendered for
 * each visible row line (the window's, with `virtualization()`, between two spacer rows standing
 * for the lines left out); the template is the row:
 *
 * ```html
 * <tbody pivotTableBody>
 *     <tr *pivotTableRows="let row" [pivotTableRow]="row.rowIndex">…</tr>
 * </tbody>
 * ```
 *
 * A row's view is kept while its line stays visible: a collapse refreshes the group's row and the
 * rows it moved, never the others, and a scroll creates only the rows that enter the window.
 */
@Directive({ selector: "ng-template[pivotTableRows]" })
export class PivotTableRows {
    constructor() {
        const context = injectContext("*pivotTableRows");
        const container = inject(ViewContainerRef);
        const injector = inject(Injector);
        const anchor = container.element.nativeElement as Comment;
        // what the list was made from: a change that keeps the grid and the window (a focus
        // move) lists nothing again
        let from: { grid: unknown; window: unknown } | null = null;
        const rows = view<RowsView>(context, ({ engine, model }, last) => {
            const grid = model.get("grid");
            const window = windowOf(engine);
            if (last && from?.grid === grid && from.window === window) {
                return last;
            }
            from = { grid, window };
            const start = window ? window.rows.start : 0;
            const end = window ? window.rows.end : grid.rows.length;
            const list: BodyRow[] = [];
            for (let line = start; line < end; line++) {
                list.push({
                    rowIndex: grid.headRowCount + line,
                    line: grid.rows[line] as VisibleLine,
                });
            }
            // a row kept by a scroll or a collapse keeps its object: its view is not refreshed
            return {
                rows: shareBy(
                    last?.rows,
                    list,
                    (row) => `${row.rowIndex}:${keyOf(row.line)}`,
                ),
                virtual: !!window,
            };
        });
        let spacers: Spacers | undefined;
        keyedViews<BodyRow, RowsContext>({
            container,
            template: inject<TemplateRef<RowsContext>>(TemplateRef),
            items: () => rows().rows,
            keyOf: (row) => keyOf(row.line),
            contextOf: (row) => ({
                get $implicit() {
                    return row();
                },
                get row() {
                    return row();
                },
            }),
            rendered: (views) => {
                const parent = anchor.parentNode;
                if (!parent) return;
                if (!rows().virtual) {
                    spacers?.before.remove();
                    spacers?.after.remove();
                    return;
                }
                spacers ??= runInInjectionContext(injector, () =>
                    createSpacers(context, anchor.ownerDocument, "rows"),
                );
                const first = views[0];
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
        _directive: PivotTableRows,
        _context: unknown,
    ): _context is RowsContext {
        return true;
    }
}
