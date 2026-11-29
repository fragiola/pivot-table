import type { VisibleLine } from "@fragiola/pivot-table";
import * as React from "react";
import { useView } from "../hooks/internal";
import { shareBy } from "../utils/equal";
import { MemoCall } from "../utils/memo-call";
import { windowOf } from "../utils/virtual-window";
import { Spacer } from "./spacer";

/** A row of the body: its grid row index and the row line it shows. */
export interface BodyRow {
    readonly rowIndex: number;
    readonly line: VisibleLine;
}

/** The props of `PivotTable.Rows`. */
export interface RowsProps {
    /**
     * called per visible row line (the window's, with `virtualization()`): render a
     * `PivotTable.Row` with its `rowIndex`. A stable function is called only for the rows that
     * change: a collapse calls it for the group's row and the rows it moved, never the others
     */
    children: (row: BodyRow) => React.ReactNode;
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
export function Rows(props: RowsProps) {
    // what the list was made from: a change that keeps the grid and the window (a focus move)
    // lists nothing again
    const from = React.useRef<{ grid: unknown; window: unknown }>(null);
    const { rows, virtual } = useView<RowsView>(
        "PivotTable.Rows",
        "rows",
        ({ engine, model }, last) => {
            const grid = model.get("grid");
            const window = windowOf(engine);
            if (
                last &&
                from.current?.grid === grid &&
                from.current.window === window
            ) {
                return last;
            }
            from.current = { grid, window };
            const start = window ? window.rows.start : 0;
            const end = window ? window.rows.end : grid.rows.length;
            const rows: BodyRow[] = [];
            for (let line = start; line < end; line++) {
                rows.push({
                    rowIndex: grid.headRowCount + line,
                    line: grid.rows[line] as VisibleLine,
                });
            }
            // a row kept by a scroll or a collapse keeps its object: its children call is skipped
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
    return (
        <>
            {virtual && <Spacer axis="rows" side="before" />}
            {rows.map((row) => (
                <MemoCall
                    key={keyOf(row.line)}
                    render={props.children}
                    arg={row}
                />
            ))}
            {virtual && <Spacer axis="rows" side="after" />}
        </>
    );
}
