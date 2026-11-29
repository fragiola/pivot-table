import type { GridCell, PartAttributes } from "@fragiola/pivot-table";
import type * as React from "react";
import { useView } from "../hooks/internal";
import { domProps, has } from "../utils/dom-props";
import { shareBy } from "../utils/equal";
import { MemoCall } from "../utils/memo-call";
import { type RowPrimitiveProps, useRenderElement } from "../utils/use-render";
import { rangeOf, windowOf } from "../utils/virtual-window";
import { Spacer } from "./spacer";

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

/** The props of `PivotTable.Row`. */
export interface RowProps extends RowPrimitiveProps<RowState> {
    /** its grid row index (`PivotTable.Cols` and `PivotTable.Rows` give it) */
    rowIndex: number;
    /**
     * called per part of the row, in order (`row-cells-by`): render `PivotTable.Corner` for the
     * corner, `PivotTable.HeaderCell` for a header cell and `PivotTable.Cell` for a value cell. A
     * stable function is called only for the parts that change
     */
    children: (cell: GridCell) => React.ReactNode;
}

/** What a row shows: its attributes, its parts, and whether a window leaves columns out. */
interface RowView {
    readonly attributes: PartAttributes;
    readonly cells: readonly GridCell[];
    readonly virtual: boolean;
}

/** A part's identity in the row. */
const keyOf = (cell: GridCell) =>
    cell.part === "corner"
        ? "corner"
        : cell.part === "cell"
          ? `c:${cell.col}`
          : `h:${cell.header.level}:${cell.header.kind}:${cell.header.path}:${cell.header.valueId ?? ""}`;

/**
 * A row of the grid (a `tr`): a head row or a row line's (`aria-level` and `aria-expanded` on a
 * compact group). It calls its children function per part, and with `virtualization()` puts the
 * spacers standing for the columns left out around the window's cells.
 */
export function Row(props: RowProps) {
    const { rowIndex, children, ...rest } = props;
    const { attributes, cells, virtual } = useView<RowView>(
        "PivotTable.Row",
        `row:${rowIndex}`,
        ({ engine, model }, last) => {
            const window = windowOf(engine);
            const cells = model.get("row-cells-by", {
                rowIndex,
                range: rangeOf(window),
            });
            return {
                attributes: engine.get("row-attributes-by", { rowIndex }),
                // a part kept by a scroll keeps its object: its children call is skipped
                cells: shareBy(last?.cells, cells, keyOf),
                virtual: !!window,
            };
        },
    );
    const level = attributes["data-level"];
    const state: RowState = {
        rowIndex,
        head: level === undefined,
        level: level === undefined ? undefined : Number(level),
        subtotal: has(attributes, "subtotal"),
        total: has(attributes, "total"),
        collapsed: has(attributes, "collapsed"),
        expanded: has(attributes, "expanded"),
    };
    // the columns' spacer goes before the first column header or cell, after the row headers
    const first = cells.findIndex(
        (cell) =>
            cell.part === "cell" ||
            (cell.part === "header-cell" && cell.axis === "cols"),
    );
    const parts = cells.map((cell) => (
        <MemoCall key={keyOf(cell)} render={children} arg={cell} />
    ));
    if (virtual) {
        parts.splice(
            first < 0 ? parts.length : first,
            0,
            <Spacer key="spacer:before" axis="cols" side="before" />,
        );
        parts.push(<Spacer key="spacer:after" axis="cols" side="after" />);
    }
    return useRenderElement("tr", rest, {
        state,
        props: { ...domProps(attributes), children: parts },
    });
}
