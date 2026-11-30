import { computed, Directive, input, type Signal } from "@angular/core";
import {
    beforeInputs,
    bindHost,
    injectContext,
    injectHost,
} from "@fragiola/pivot-table-angular/internal";
import {
    type CellState,
    cellView,
    type ValueGridCell,
} from "../inject/inject-cell";

/** What a cell shows before its part is set (a binding on its element may read it first). */
const UNSET: CellState = {
    value: null,
    kind: undefined,
    count: 0,
    valueId: null,
    rowKey: [],
    colKey: [],
    subtotal: false,
    total: false,
    tabStop: false,
    focused: false,
};

/**
 * A value cell, on the app's `td`: `<td [pivotTableCell]="cell">` for a value part of
 * `*pivotTableRowCell` (`role="gridcell"`), a stop of the roving focus. Its content (the value
 * formatted: yours, `Intl.NumberFormat`) reads `#c="pivotTableCell"`'s `state()`, which changes
 * only when the cell's own value or attributes do (not when a collapse only moved it).
 */
@Directive({ selector: "[pivotTableCell]", exportAs: "pivotTableCell" })
export class PivotTableCell {
    /** the value part `*pivotTableRowCell` gives */
    readonly pivotTableCell = input.required<ValueGridCell>();

    private readonly snapshot = cellView(
        injectContext("[pivotTableCell]"),
        () => this.pivotTableCell(),
    );

    /** what the cell shows */
    readonly state: Signal<CellState> = computed(() =>
        beforeInputs(UNSET, () => this.snapshot().state),
    );

    constructor() {
        bindHost(injectHost(), this.snapshot);
    }
}
