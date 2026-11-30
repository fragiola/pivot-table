import { computed, Directive, input, type Signal } from "@angular/core";
import {
    beforeInputs,
    bindHost,
    injectContext,
    injectHost,
} from "@fragiola/pivot-table-angular/internal";
import {
    type HeaderCellState,
    type HeaderGridCell,
    headerCellView,
} from "../inject/inject-header-cell";

/** What a header shows before its part is set (a binding on its element may read it first). */
const UNSET: HeaderCellState = {
    axis: "rows",
    key: [],
    kind: "group",
    level: 0,
    valueId: null,
    group: false,
    collapsed: false,
    subtotal: false,
    total: false,
    missing: false,
    continued: false,
    tabStop: false,
    focused: false,
};

/**
 * A header cell, on the app's `th`: `<th [pivotTableHeaderCell]="cell">` for a header part of
 * `*pivotTableRowCell`, a `columnheader` or a `rowheader` with its spans, a stop of the roving
 * focus. On a group, Enter and Space toggle it; in the compact tree column Right expands or goes
 * in and Left collapses or goes out (D6). Its content (the key's label, a `[pivotTableGroupToggle]`
 * button) is yours; `#h="pivotTableHeaderCell"` gives its `state()`.
 */
@Directive({
    selector: "[pivotTableHeaderCell]",
    exportAs: "pivotTableHeaderCell",
})
export class PivotTableHeaderCell {
    /** the header part `*pivotTableRowCell` gives */
    readonly pivotTableHeaderCell = input.required<HeaderGridCell>();

    private readonly snapshot = headerCellView(
        injectContext("[pivotTableHeaderCell]"),
        () => this.pivotTableHeaderCell(),
    );

    /** what the header cell shows */
    readonly state: Signal<HeaderCellState> = computed(() =>
        beforeInputs(UNSET, () => this.snapshot().state),
    );

    constructor() {
        bindHost(injectHost(), this.snapshot);
    }
}
