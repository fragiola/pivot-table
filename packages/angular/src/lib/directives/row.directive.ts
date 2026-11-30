import { computed, Directive, input, type Signal } from "@angular/core";
import type { GridCell } from "@fragiola/pivot-table";
import {
    type Attributes,
    beforeInputs,
    bindPart,
    has,
    present,
    rangeOf,
    shareBy,
    windowOf,
} from "@fragiola/pivot-table-angular/internal";

/** What a row shows. */
export interface RowState {
    readonly rowIndex: number;
    /** a row of the head (a column header level), not of a row line */
    readonly head: boolean;
    /** the row line's depth (0 for the grand total; none in the head) */
    readonly level: number | undefined;
    /** a group's own line (its subtotal) or a subtotal line */
    readonly subtotal: boolean;
    readonly total: boolean;
    readonly collapsed: boolean;
    readonly expanded: boolean;
}

/** What a row shows: its attributes, its parts, and whether a window leaves columns out. */
interface RowView {
    readonly attributes: Attributes;
    readonly cells: readonly GridCell[];
    readonly virtual: boolean;
}

/** What a row shows before its index is set (a binding on its element may read it first). */
const UNSET: RowState = {
    rowIndex: -1,
    head: true,
    level: undefined,
    subtotal: false,
    total: false,
    collapsed: false,
    expanded: false,
};

/** A part's identity in the row. */
export const cellKeyOf = (cell: GridCell) =>
    cell.part === "corner"
        ? "corner"
        : cell.part === "cell"
          ? `c:${cell.col}`
          : `h:${cell.header.level}:${cell.header.kind}:${cell.header.path}:${cell.header.valueId ?? ""}`;

/**
 * A row of the grid, on the app's `tr`: `<tr [pivotTableRow]="rowIndex">` (a `*pivotTableCols`
 * or `*pivotTableRows` template gives the index), a head row or a row line's (`aria-level` and
 * `aria-expanded` on a compact group), with a `*pivotTableRowCell` template in it rendered per
 * part of the row. With `virtualization()` it puts the spacers standing for the columns left out
 * around the window's cells. `#r="pivotTableRow"` gives its `state()`.
 */
@Directive({ selector: "[pivotTableRow]", exportAs: "pivotTableRow" })
export class PivotTableRow {
    /** its grid row index */
    readonly pivotTableRow = input.required<number>();

    private readonly part = bindPart<RowView>(
        "[pivotTableRow]",
        ({ engine, model }, last) => {
            const rowIndex = this.pivotTableRow();
            const window = windowOf(engine);
            const cells = model.get("row-cells-by", {
                rowIndex,
                range: rangeOf(window),
            });
            return {
                attributes: present(
                    engine.get("row-attributes-by", { rowIndex }),
                ),
                // a part kept by a scroll keeps its object: its view is not refreshed
                cells: shareBy(last?.cells, cells, cellKeyOf),
                virtual: !!window,
            };
        },
    );

    /** @internal the root's context, for the row's parts */
    readonly context = this.part.context;

    /** @internal the row's parts in order (`row-cells-by`), and whether a window leaves columns out */
    readonly cells: Signal<{
        readonly cells: readonly GridCell[];
        readonly virtual: boolean;
    }> = computed(() => {
        const { cells, virtual } = this.part.snapshot();
        return { cells, virtual };
    });

    /** what the row shows */
    readonly state: Signal<RowState> = computed(() =>
        beforeInputs(UNSET, () => {
            const { attributes } = this.part.snapshot();
            const level = attributes["data-level"];
            return {
                rowIndex: this.pivotTableRow(),
                head: level === undefined,
                level: level === undefined ? undefined : Number(level),
                subtotal: has(attributes, "subtotal"),
                total: has(attributes, "total"),
                collapsed: has(attributes, "collapsed"),
                expanded: has(attributes, "expanded"),
            };
        }),
    );
}
