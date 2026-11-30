import { computed, type Signal } from "@angular/core";
import type { Axis, GridCell, KeyPath, LineKind } from "@fragiola/pivot-table";
import {
    type Attributes,
    has,
    injectContext,
    type PivotTableContext,
    present,
    type StyleRecord,
    view,
} from "@fragiola/pivot-table-angular/internal";
import { getter, type ValueOrGetter } from "./internal";

/** A header cell of a row, as `*pivotTableRowCell` gives it. */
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

/** What `injectHeaderCell` gives: the header's state, and its element's attributes and style. */
export interface InjectHeaderCellResult {
    readonly state: Signal<HeaderCellState>;
    /** its role, spans, part and position attributes and tab stop, as the element takes them */
    readonly props: Signal<Attributes>;
    /** its structural style (sticky over a virtual window), camelCase */
    readonly style: Signal<StyleRecord | undefined>;
}

/** @internal a header cell's snapshot: what `[pivotTableHeaderCell]` keeps on its host */
export function headerCellView(
    context: PivotTableContext,
    cell: () => HeaderGridCell,
) {
    return view(context, ({ engine }) => {
        const each = cell();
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
            attributes: present(attributes),
            style: engine.get("style-by", {
                part: "header-cell",
                axis,
                index,
            }),
            state,
        };
    });
}

/**
 * A header cell (React's `useHeaderCell`, the part of `[pivotTableHeaderCell]`) for a component of
 * yours: a column header or a row header, from `*pivotTableRowCell`; `cell` is a value or a getter.
 */
export function injectHeaderCell(
    cell: ValueOrGetter<HeaderGridCell>,
): InjectHeaderCellResult {
    const snapshot = headerCellView(
        injectContext("injectHeaderCell"),
        getter(cell),
    );
    return {
        state: computed(() => snapshot().state),
        props: computed(() => snapshot().attributes),
        style: computed(() => snapshot().style),
    };
}
