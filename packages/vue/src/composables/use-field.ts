import type {
    AreaName,
    Datatype,
    DefaultTypes,
    FieldName,
    PivotTableTypes,
} from "@fragiola/pivot-table";
import {
    type ComputedRef,
    computed,
    type MaybeRefOrGetter,
    nextTick,
    toValue,
} from "vue";
import { usePivotTableContext } from "../context";
import { domProps, has, type PartProps } from "../utils/dom-props";
import { type ElementRef, elementRef } from "../utils/render";
import { useView } from "./internal";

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

/** What `useField` gives: the field's state, and the props of its element. */
export interface UseFieldResult<T extends PivotTableTypes = DefaultTypes> {
    readonly state: ComputedRef<FieldState<T>>;
    /**
     * its part attributes, its tab stop with `dragAndDrop()`, its structural style, and a template
     * ref that keeps the focus on it when a drop moves it to another area: `v-bind` them
     */
    readonly props: ComputedRef<PartProps & { readonly ref: ElementRef }>;
}

/**
 * A field of the field list (the composable of `PivotTable.Field`) on your own element: its
 * attributes and state; `field` is a value, a ref or a getter. With `dragAndDrop()` it is what the
 * pointer drags and what Space grabs.
 */
export function useField<T extends PivotTableTypes = DefaultTypes>(
    field: MaybeRefOrGetter<FieldName<T>>,
): UseFieldResult<T> {
    const { store } = usePivotTableContext("useField");
    // a field moved to another area mounts a new element (before or after the old one goes, as Vue
    // patches the areas): the focus follows it there once the flush is done
    const ref = elementRef((element) => {
        const name = toValue(field);
        store.fields.set(name, element);
        return () => {
            if (store.fields.get(name) === element) store.fields.delete(name);
            if (element !== element.ownerDocument.activeElement) return;
            void nextTick().then(() => {
                const next = store.fields.get(name);
                if (next && next !== element) next.focus();
            });
        };
    });
    const view = useView("useField", ({ engine, model }) => {
        const name = toValue(field);
        const attributes = engine.get("field-attributes-by", { field: name });
        const style = engine.get("style-by", { part: "field", field: name });
        const state: FieldState<T> = {
            field: name,
            area: (attributes?.["data-area"] as AreaName) ?? "unused",
            datatype: model.get("fields").find((each) => each.name === name)
                ?.datatype,
            filtered: has(attributes, "filtered"),
            dragging: has(attributes, "dragging"),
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
        props: computed(() => ({ ...view.value.props, ref })),
    };
}
