import {
    computed,
    Directive,
    effect,
    input,
    type Signal,
    untracked,
} from "@angular/core";
import {
    beforeInputs,
    bindHost,
    injectContext,
    injectHost,
} from "@fragiola/pivot-table-angular/internal";
import { type FieldState, fieldView } from "../inject/inject-field";

/** What a field shows before its name is set (a binding on its element may read it first). */
const UNSET: FieldState = {
    field: "",
    area: "unused",
    datatype: undefined,
    filtered: false,
    dragging: false,
};

/**
 * A field of the field list, on the app's element: `<button [pivotTableField]="field">` (in an
 * area's `*pivotTableAreaItem`; its label is yours). With `dragAndDrop()` it is a tab stop of its
 * own: the pointer drags it, Space grabs it, the arrows go through the places it may take, Enter
 * drops and Escape cancels. `#f="pivotTableField"` gives its `state()`.
 */
@Directive({ selector: "[pivotTableField]", exportAs: "pivotTableField" })
export class PivotTableField {
    /** the field's name */
    readonly pivotTableField = input.required<string>();

    private readonly snapshot = fieldView(
        injectContext("[pivotTableField]"),
        () => this.pivotTableField(),
    );

    /** what the field shows */
    readonly state: Signal<FieldState> = computed(() =>
        beforeInputs(UNSET, () => this.snapshot().state),
    );

    constructor() {
        const host = injectHost();
        const context = injectContext("[pivotTableField]");
        bindHost(host, this.snapshot);
        // its element, by name: a field moved to another area takes the focus back on its new one
        effect((onCleanup) => {
            const name = this.pivotTableField();
            const { store } = context.instance();
            untracked(() => store.fields.set(name, host));
            onCleanup(() => {
                if (store.fields.get(name) === host) store.fields.delete(name);
            });
        });
    }
}
