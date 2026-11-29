import type { VisibleLine } from "@fragiola/pivot-table";
import { h } from "vue";
import { useView } from "../composables/internal";
import { shareBy } from "../utils/equal";
import { MemoCall, memoSlot, type SlotCall } from "../utils/memo-call";
import {
    definePrimitive,
    type PivotTableComponent,
    type SlotFunction,
} from "../utils/primitive";
import { windowOf } from "../utils/virtual-window";
import { Spacer } from "./spacer";

/** A row of the body: its grid row index and the row line it shows. */
export interface BodyRow {
    readonly rowIndex: number;
    readonly line: VisibleLine;
}

/** The props of `PivotTable.Rows`: none. */
export type RowsProps = Record<never, never>;

/** The slots of `PivotTable.Rows`. */
export interface RowsSlots {
    /**
     * renders a visible row line (`v-slot="{ row }"`; the window's, with `virtualization()`):
     * render a `PivotTable.Row` with its `row.rowIndex`. Called again only for the rows that
     * change: a collapse calls it for the group's row and the rows it moved, never the others
     */
    default?: SlotFunction<{ row: BodyRow }>;
}

/** What the rows show: the lines, and whether a window leaves some out. */
interface RowsView {
    readonly rows: readonly BodyRow[];
    readonly virtual: boolean;
}

/** A line's identity in the list (its element is kept while it stays visible). */
const keyOf = (line: VisibleLine) =>
    `${line.kind}:${line.path}:${line.valueId ?? ""}`;

/**
 * The body's rows: one per visible row line, or with `virtualization()` the window's lines between
 * two spacer rows standing for the lines left out. It renders no element of its own.
 */
export const Rows: PivotTableComponent<RowsProps, RowsSlots> = definePrimitive<
    RowsProps,
    RowsSlots
>("Rows", [], (_, { slots }) => {
    const call = memoSlot<{ row: BodyRow }>(slots);
    // what the list was made from: a change that keeps the grid and the window (a focus move)
    // lists nothing again
    let from: { grid: unknown; window: unknown } | null = null;
    const view = useView<RowsView>(
        "PivotTable.Rows",
        ({ engine, model }, last) => {
            const grid = model.get("grid");
            const window = windowOf(engine);
            if (last && from?.grid === grid && from.window === window) {
                return last;
            }
            from = { grid, window };
            const start = window ? window.rows.start : 0;
            const end = window ? window.rows.end : grid.rows.length;
            const rows: BodyRow[] = [];
            for (let line = start; line < end; line++) {
                rows.push({
                    rowIndex: grid.headRowCount + line,
                    line: grid.rows[line] as VisibleLine,
                });
            }
            // a row kept by a scroll or a collapse keeps its object: its slot call is skipped
            return {
                rows: shareBy(
                    last?.rows,
                    rows,
                    (row) => `${row.rowIndex}:${keyOf(row.line)}`,
                ),
                virtual: !!window,
            };
        },
    );
    return () => {
        const { rows, virtual } = view.value;
        const each = call() as SlotCall<Record<string, unknown>> | undefined;
        const children = rows.map((row) =>
            h(MemoCall, {
                key: keyOf(row.line),
                call: each,
                name: "row",
                arg: row,
            }),
        );
        return virtual
            ? [
                  h(Spacer, {
                      key: "spacer:before",
                      axis: "rows",
                      side: "before",
                  }),
                  ...children,
                  h(Spacer, {
                      key: "spacer:after",
                      axis: "rows",
                      side: "after",
                  }),
              ]
            : children;
    };
});
