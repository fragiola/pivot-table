import { computed, Directive, type Signal } from "@angular/core";
import type { RowLayout } from "@fragiola/pivot-table";
import { bindPart, present } from "@fragiola/pivot-table-angular/internal";

/** What the table shows. */
export interface TableState {
    /** `compact` (a treegrid, one tree column) or `tabular` (a grid, a column per row field) */
    readonly rowLayout: RowLayout;
}

/**
 * The table, on the app's `table`: `<table pivotTableTable aria-label="…">` (its accessible name is
 * yours), a `treegrid` in the compact row layout, a `grid` in the tabular one, with one tab stop and
 * a roving focus over every header and cell (D6). Its head and body are `[pivotTableHead]` and
 * `[pivotTableBody]`.
 */
@Directive({ selector: "[pivotTableTable]", exportAs: "pivotTableTable" })
export class PivotTableTable {
    private readonly part = bindPart(
        "[pivotTableTable]",
        ({ engine, model }) => ({
            attributes: present(
                engine.get("part-attributes-by", { part: "table" }),
            ),
            rowLayout: model.get("grid").rowLayout,
        }),
    );

    /** what the table shows */
    readonly state: Signal<TableState> = computed(() => ({
        rowLayout: this.part.snapshot().rowLayout,
    }));
}
