import type {
    DefaultTypes,
    FieldName,
    PivotTableTypes,
} from "@fragiola/pivot-table";
import { type FieldState, useField } from "../composables/use-field";
import {
    definePrimitive,
    type PivotTableComponent,
    type PrimitiveProps,
    type SlotFunction,
} from "../utils/primitive";
import { type RenderSlot, renderElement } from "../utils/render";

/** The props of `PivotTable.Field`. */
export interface FieldProps<T extends PivotTableTypes = DefaultTypes>
    extends PrimitiveProps {
    field: FieldName<T>;
}

/** The slots of `PivotTable.Field`. */
export interface FieldSlots<T extends PivotTableTypes = DefaultTypes>
    extends RenderSlot<FieldState<T>> {
    /** its content (the field's label: yours) */
    default?: SlotFunction<FieldState<T>>;
}

/**
 * A field in an area (`PivotTable.Area`'s slot gives its name). With `dragAndDrop()` it is a tab
 * stop of its own: the pointer drags it, Space grabs it, the arrows go through the places it may
 * take, Enter drops and Escape cancels.
 */
export const Field: PivotTableComponent<FieldProps, FieldSlots> =
    definePrimitive<FieldProps, FieldSlots>(
        "Field",
        ["field", "as"],
        (props, { attrs, slots }) => {
            const { state, props: own } = useField(() => props.field);
            return () => {
                const { style, ref, ...attributes } = own.value;
                return renderElement({
                    tag: "div",
                    as: props.as,
                    attrs,
                    render: slots.render,
                    state: state.value,
                    props: attributes,
                    style,
                    ref,
                    children: () => slots.default?.(state.value),
                });
            };
        },
    );
