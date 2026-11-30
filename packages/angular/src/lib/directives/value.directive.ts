import { computed, Directive, input, type Signal } from "@angular/core";
import {
    beforeInputs,
    bindHost,
    injectContext,
    injectHost,
} from "@fragiola/pivot-table-angular/internal";
import { type ValueState, valueView } from "../inject/inject-value";

/** What a value shows before its id is set (a binding on its element may read it first). */
const UNSET: ValueState = { valueId: "", value: undefined, kind: undefined };

/**
 * A value in the values area, on the app's element: `<div [pivotTableValue]="valueId">` (in the
 * values area's `*pivotTableAreaItem`). Its content (its label, its aggregator picker) is yours,
 * wired by `injectValueControls`. `#v="pivotTableValue"` gives its `state()`.
 */
@Directive({ selector: "[pivotTableValue]", exportAs: "pivotTableValue" })
export class PivotTableValue {
    /** the value's id */
    readonly pivotTableValue = input.required<string>();

    private readonly snapshot = valueView(
        injectContext("[pivotTableValue]"),
        () => this.pivotTableValue(),
    );

    /** what the value shows */
    readonly state: Signal<ValueState> = computed(() =>
        beforeInputs(UNSET, () => this.snapshot().state),
    );

    constructor() {
        bindHost(injectHost(), this.snapshot);
    }
}
