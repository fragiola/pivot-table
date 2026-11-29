// What the computation gives the reads (D8): the visible lines of each axis, their header cells
// and the cells. Types cost no bytes.
import type {
    AggregatorKind,
    CellValue,
} from "../aggregators/define-aggregator";
import type { KeyPath } from "../document/pivot-table-types";

/**
 * What a line of an axis is: a group (a compact row: its header and its subtotal cells, or a
 * collapsed group anywhere), a leaf, a group's subtotal after its children (nested headers), or
 * the grand total.
 */
export type LineKind = "group" | "leaf" | "subtotal" | "total";

/** A visible row or column of the table's body. */
export interface VisibleLine {
    /** the group's key from the axis root (`[]` for the grand total) */
    readonly key: KeyPath;
    /** how deep the group is: its key's length (0 for the grand total) */
    readonly depth: number;
    readonly kind: LineKind;
    readonly collapsed: boolean;
    /** the line shows value cells (a compact group without subtotals shows none) */
    readonly cells: boolean;
    /** the index path in the visible tree (`/0/2`; `""` for the grand total) */
    readonly path: string;
    /** the value this line shows when the values are laid along this axis, else `null` */
    readonly valueId: string | null;
}

/** A header cell of an axis: where it starts and how many lines it spans, and its header levels. */
export interface HeaderCell {
    readonly key: KeyPath;
    /** `value` for a value's header (several values along this axis) */
    readonly kind: LineKind | "value";
    readonly collapsed: boolean;
    readonly path: string;
    readonly valueId: string | null;
    /** the first visible line it covers, and how many */
    readonly start: number;
    readonly span: number;
    /** the first header level it is on (a column header's row, a row header's column), and how many */
    readonly level: number;
    readonly levels: number;
}

/** A cell's value, its aggregator's kind and how many records it holds. */
export interface Cell {
    readonly value: CellValue;
    readonly kind: AggregatorKind;
    readonly count: number;
}

/** An axis as the body shows it: its lines, one per value when the values are along it. */
export interface AxisView {
    readonly lines: readonly VisibleLine[];
    readonly headers: readonly HeaderCell[];
}
