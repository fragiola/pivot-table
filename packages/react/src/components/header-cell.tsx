import type * as React from "react";
import {
    type HeaderCellState,
    type HeaderGridCell,
    useHeaderCell,
} from "../hooks/use-header-cell";
import { MemoCall } from "../utils/memo-call";
import { type CellPrimitiveProps, useRenderElement } from "../utils/use-render";

/** The props of `PivotTable.HeaderCell`. */
export interface HeaderCellProps extends CellPrimitiveProps<HeaderCellState> {
    /** the header cell part `PivotTable.Row`'s children function gives */
    cell: HeaderGridCell;
    /**
     * its content (the key's label, a collapse toggle wired by `useGroupToggle`: yours), or a
     * function of its state, called again only when the state changes
     */
    children?:
        | React.ReactNode
        | ((state: HeaderCellState) => React.ReactNode)
        | undefined;
}

/**
 * A header cell (a `th`): a `columnheader` or a `rowheader` with its spans, a stop of the roving
 * focus. On a group, Enter and Space toggle it; in the compact tree column Right expands or goes
 * in and Left collapses or goes out (D6).
 */
export function HeaderCell(props: HeaderCellProps) {
    const { cell, children, ...rest } = props;
    const { state, props: own } = useHeaderCell(cell);
    const { style, ...attributes } = own;
    return useRenderElement("th", rest, {
        state,
        props: {
            ...attributes,
            children:
                typeof children === "function" ? (
                    <MemoCall render={children} arg={state} />
                ) : (
                    children
                ),
        },
        style,
    });
}
