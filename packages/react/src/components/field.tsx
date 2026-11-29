import type {
    DefaultTypes,
    FieldName,
    PivotTableTypes,
} from "@fragiola/pivot-table";
import type * as React from "react";
import { type FieldState, useField } from "../hooks/use-field";
import { type DivPrimitiveProps, useRenderElement } from "../utils/use-render";

/** The props of `PivotTable.Field`. */
export interface FieldProps<T extends PivotTableTypes = DefaultTypes>
    extends DivPrimitiveProps<FieldState<T>> {
    field: FieldName<T>;
    /** its content (the field's label: yours) */
    children?: React.ReactNode;
}

/**
 * A field in an area (`PivotTable.Area`'s children function gives its name). With
 * `dragAndDrop()` it is a tab stop of its own: the pointer drags it, Space grabs it, the arrows go
 * through the places it may take, Enter drops and Escape cancels.
 */
export function Field<T extends PivotTableTypes = DefaultTypes>(
    props: FieldProps<T>,
) {
    const { field, children, ...rest } = props;
    const { state, props: own } = useField<T>(field);
    const { style, ref, ...attributes } = own;
    return useRenderElement("div", rest, {
        state,
        ref,
        props: { ...attributes, children },
        style,
    });
}
