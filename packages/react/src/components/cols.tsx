import type * as React from "react";
import { useView } from "../hooks/internal";
import { MemoCall } from "../utils/memo-call";

/** The props of `PivotTable.Cols`. */
export interface ColsProps {
    /**
     * called per row of the head (one per column header level), with its grid row index: render a
     * `PivotTable.Row`. A stable function is called only for the rows that change
     */
    children: (rowIndex: number) => React.ReactNode;
}

/** The head's rows: the column headers' levels, each a row of the grid. It renders no element. */
export function Cols(props: ColsProps) {
    const count = useView(
        "PivotTable.Cols",
        "cols",
        ({ model }) => model.get("grid").headRowCount,
    );
    return Array.from({ length: count }, (_, rowIndex) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: the rows are the head's levels
        <MemoCall key={rowIndex} render={props.children} arg={rowIndex} />
    ));
}
