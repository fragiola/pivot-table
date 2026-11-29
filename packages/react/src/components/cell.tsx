import type * as React from "react";
import { type CellState, useCell, type ValueGridCell } from "../hooks/use-cell";
import { MemoCall } from "../utils/memo-call";
import { type CellPrimitiveProps, useRenderElement } from "../utils/use-render";

/** The props of `PivotTable.Cell`. */
export interface CellProps extends CellPrimitiveProps<CellState> {
    /** the value cell part `PivotTable.Row`'s children function gives */
    cell: ValueGridCell;
    /**
     * its content (the value formatted: yours, `Intl.NumberFormat`), or a function of its state,
     * called again only when the state changes (not when a collapse only moved the cell)
     */
    children?:
        | React.ReactNode
        | ((state: CellState) => React.ReactNode)
        | undefined;
}

/**
 * A value cell (a `td`, `role="gridcell"`): a stop of the roving focus. It renders again only when
 * its own value or attributes change.
 */
export function Cell(props: CellProps) {
    const { cell, children, ...rest } = props;
    const { state, props: own } = useCell(cell);
    return useRenderElement("td", rest, {
        state,
        props: {
            ...own,
            children:
                typeof children === "function" ? (
                    <MemoCall render={children} arg={state} />
                ) : (
                    children
                ),
        },
    });
}
