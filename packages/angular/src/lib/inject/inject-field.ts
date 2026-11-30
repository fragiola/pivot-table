import { computed, type Signal } from "@angular/core";
import type {
    AreaName,
    Datatype,
    DefaultTypes,
    FieldName,
    PivotTableTypes,
} from "@fragiola/pivot-table";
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

/** What a field of the field list shows. */
export interface FieldState<T extends PivotTableTypes = DefaultTypes> {
    readonly field: FieldName<T>;
    /** where it is: an axis, or on neither (`unused`) */
    readonly area: AreaName;
    readonly datatype: Datatype | undefined;
    /** a filter applies to it */
    readonly filtered: boolean;
    /** it is being dragged (with `dragAndDrop()`) */
    readonly dragging: boolean;
}

/** What `injectField` gives: the field's state, and its element's attributes and style. */
export interface InjectFieldResult<T extends PivotTableTypes = DefaultTypes> {
    readonly state: Signal<FieldState<T>>;
    /** its part attributes and its tab stop with `dragAndDrop()`, as the element takes them */
    readonly props: Signal<Attributes>;
    /** its structural style (`touch-action` with `dragAndDrop()`), camelCase */
    readonly style: Signal<StyleRecord | undefined>;
}

/** @internal a field's snapshot: what `[pivotTableField]` keeps on its host */
export function fieldView<T extends PivotTableTypes>(
    context: PivotTableContext,
    field: () => FieldName<T>,
) {
    return view(context, ({ engine, model }) => {
        const name = field();
        const attributes = engine.get("field-attributes-by", { field: name });
        const state: FieldState<T> = {
            field: name,
            area: (attributes?.["data-area"] as AreaName) ?? "unused",
            datatype: model.get("fields").find((each) => each.name === name)
                ?.datatype,
            filtered: has(attributes, "filtered"),
            dragging: has(attributes, "dragging"),
        };
        return {
            attributes: present(attributes),
            style: engine.get("style-by", { part: "field", field: name }),
            state,
        };
    });
}

/**
 * A field of the field list (React's `useField`, the part of `[pivotTableField]`) for a component
 * of yours: its state and its element's attributes; `field` is a value or a getter. With
 * `dragAndDrop()` it is what the pointer drags and what Space grabs: put `[pivotTableField]` on
 * that element.
 */
export function injectField<T extends PivotTableTypes = DefaultTypes>(
    field: ValueOrGetter<FieldName<T>>,
): InjectFieldResult<T> {
    const snapshot = fieldView<T>(injectContext("injectField"), getter(field));
    return {
        state: computed(() => snapshot().state),
        props: computed(() => snapshot().attributes),
        style: computed(() => snapshot().style),
    };
}
