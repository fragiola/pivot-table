import {
    Directive,
    inject,
    TemplateRef,
    ViewContainerRef,
} from "@angular/core";
import { injectContext, view } from "@fragiola/pivot-table-angular/internal";
import { keyedViews } from "../utils/keyed-views";

/** The context of a `*pivotTableCols` template: `let rowIndex`. */
export interface ColsContext {
    /** the head row's grid row index */
    readonly $implicit: number;
    readonly rowIndex: number;
}

/**
 * The head's rows (React's `Cols` children): a template inside a `[pivotTableHead]`, rendered for
 * each column header level with its grid row index; the template is the row:
 *
 * ```html
 * <thead pivotTableHead>
 *     <tr *pivotTableCols="let rowIndex" [pivotTableRow]="rowIndex">…</tr>
 * </thead>
 * ```
 *
 * A row's view is created when its level appears and kept while it stays.
 */
@Directive({ selector: "ng-template[pivotTableCols]" })
export class PivotTableCols {
    constructor() {
        const count = view(
            injectContext("*pivotTableCols"),
            ({ model }) => model.get("grid").headRowCount,
        );
        let indexes: readonly number[] = [];
        keyedViews<number, ColsContext>({
            container: inject(ViewContainerRef),
            template: inject<TemplateRef<ColsContext>>(TemplateRef),
            items: () => {
                const length = count();
                if (indexes.length !== length) {
                    indexes = Array.from({ length }, (_, index) => index);
                }
                return indexes;
            },
            keyOf: String,
            contextOf: (rowIndex) => ({
                get $implicit() {
                    return rowIndex();
                },
                get rowIndex() {
                    return rowIndex();
                },
            }),
        });
    }

    static ngTemplateContextGuard(
        _directive: PivotTableCols,
        _context: unknown,
    ): _context is ColsContext {
        return true;
    }
}
