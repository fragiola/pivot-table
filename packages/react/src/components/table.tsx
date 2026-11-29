import type { RowLayout } from "@fragiola/pivot-table";
import type * as React from "react";
import { useView } from "../hooks/internal";
import { domProps } from "../utils/dom-props";
import {
    type TablePrimitiveProps,
    useRenderElement,
} from "../utils/use-render";

/** What the table shows. */
export interface TableState {
    /** `compact` (a treegrid, one tree column) or `tabular` (a grid, a column per row field) */
    readonly rowLayout: RowLayout;
}

/** The props of `PivotTable.Table`. */
export interface TableProps extends TablePrimitiveProps<TableState> {
    /** its head and body (`PivotTable.Head`, `PivotTable.Body`); its accessible name is yours */
    children?: React.ReactNode;
}

/**
 * The table (a `table`): a `treegrid` in the compact row layout, a `grid` in the tabular one, with
 * one tab stop and a roving focus over every header and cell (D6).
 */
export function Table(props: TableProps) {
    const { children, ...rest } = props;
    const [attributes, rowLayout] = useView(
        "PivotTable.Table",
        "table",
        ({ engine, model }) =>
            [
                engine.get("part-attributes-by", { part: "table" }),
                model.get("grid").rowLayout,
            ] as const,
    );
    return useRenderElement("table", rest, {
        state: { rowLayout },
        props: { ...domProps(attributes), children },
    });
}
