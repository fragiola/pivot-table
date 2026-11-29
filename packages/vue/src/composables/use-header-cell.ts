import type { Axis, GridCell, KeyPath, LineKind } from "@fragiola/pivot-table";
import {
    type ComputedRef,
    computed,
    type MaybeRefOrGetter,
    toValue,
} from "vue";
import { domProps, has, type PartProps } from "../utils/dom-props";
import { useView } from "./internal";

/** A header cell of a row, as `PivotTable.Row`'s slot gives it. */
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
    readonly state: ComputedRef<HeaderCellState>;
    /** its role, spans, part and position attributes, tab stop and structural style: `v-bind` them */
    readonly props: ComputedRef<PartProps>;
}

/**
 * A header cell (the composable of `PivotTable.HeaderCell`) on your own element: a column header
 * or a row header, from `PivotTable.Row`'s slot; `cell` is a value, a ref or a getter.
 */
export function useHeaderCell(
    cell: MaybeRefOrGetter<HeaderGridCell>,
): UseHeaderCellResult {
    const view = useView("useHeaderCell", ({ engine }) => {
        const each = toValue(cell);
        const { axis, index, header, continued } = each;
        // a header cut by a window starts at the window's first line along its axis
        const from = continued
            ? header.start +
              header.span -
              (axis === "rows" ? each.rowSpan : each.colSpan)
            : undefined;
        const attributes = engine.get("header-attributes-by", {
            axis,
            index,
            from,
        });
        const style = engine.get("style-by", {
            part: "header-cell",
            axis,
            index,
        });
        const state: HeaderCellState = {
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
        };
        return {
            props: {
                ...domProps(attributes),
                ...(style && { style: { ...style } }),
            },
            state,
        };
    });
    return {
        state: computed(() => view.value.state),
        props: computed(() => view.value.props),
    };
}
