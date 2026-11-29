import type { Axis, GridCell, KeyPath, LineKind } from "@fragiola/pivot-table";
import { domProps, has, type PartProps } from "../utils/dom-props";
import { useShared, useView } from "./internal";

/** A header cell of a row, as `row-cells-by` gives it. */
export type HeaderGridCell = Extract<GridCell, { part: "header-cell" }>;

/** What a header cell shows. */
export interface HeaderCellState {
    readonly axis: Axis;
    /** the group's key from the axis root (`[]` for the grand total) */
    readonly key: KeyPath;
    /** `value` for a value's header (several values along the axis) */
    readonly kind: LineKind | "value";
    /** its header level (a column header's row, a row header's column) */
    readonly level: number;
    /** the value a value's header (or its line) stands for */
    readonly valueId: string | null;
    /** a group that can collapse and expand (Enter or Space toggles it) */
    readonly group: boolean;
    readonly collapsed: boolean;
    readonly subtotal: boolean;
    readonly total: boolean;
    /** a key of the missing bucket (a missing value, `null` or `undefined`): its label is yours */
    readonly missing: boolean;
    /** a header cut by a virtual window's start, repeated in its first line */
    readonly continued: boolean;
    /** it is the table's tab stop (`tabindex="0"`) */
    readonly tabStop: boolean;
    /** it has the focus */
    readonly focused: boolean;
}

/** What `useHeaderCell` gives: the header's state, and the props of its element. */
export interface UseHeaderCellResult {
    readonly state: HeaderCellState;
    /** its role, spans, part and position attributes, tab stop and structural style: spread them */
    readonly props: PartProps;
}

/**
 * A header cell (the part hook of `PivotTable.HeaderCell`) on your own element: a column header or
 * a row header, from `PivotTable.Row`'s children function.
 */
export function useHeaderCell(cell: HeaderGridCell): UseHeaderCellResult {
    const { axis, index, header, continued } = cell;
    // a header cut by a window starts at the window's first line along its axis
    const from = continued
        ? header.start +
          header.span -
          (axis === "rows" ? cell.rowSpan : cell.colSpan)
        : undefined;
    const [attributes, style] = useView(
        "useHeaderCell",
        `header:${axis}:${index}:${from ?? ""}`,
        ({ engine }) =>
            [
                engine.get("header-attributes-by", { axis, index, from }),
                engine.get("style-by", { part: "header-cell", axis, index }),
            ] as const,
    );
    const state = useShared<HeaderCellState>({
        axis,
        key: header.key,
        kind: header.kind,
        level: header.level,
        valueId: header.valueId,
        group: header.kind === "group",
        collapsed: has(attributes, "collapsed"),
        subtotal: has(attributes, "subtotal"),
        total: has(attributes, "total"),
        missing: has(attributes, "missing"),
        continued,
        tabStop: attributes.tabindex === 0,
        focused: has(attributes, "focused"),
    });
    return {
        state,
        props: {
            ...domProps(attributes),
            ...(style && { style: { ...style } }),
        },
    };
}
