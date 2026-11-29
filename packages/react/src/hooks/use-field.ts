import type {
    AreaName,
    Datatype,
    DefaultTypes,
    FieldName,
    PivotTableTypes,
} from "@fragiola/pivot-table";
import * as React from "react";
import { usePivotTableContext } from "../context";
import { domProps, has, type PartProps } from "../utils/dom-props";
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
    readonly state: FieldState<T>;
    /**
     * its part attributes, its tab stop with `dragAndDrop()`, its structural style, and a ref that
     * keeps the focus on it when a drop moves it to another area: spread them
     */
    readonly props: PartProps & {
        readonly ref: React.RefCallback<HTMLElement>;
    };
}

/**
 * A field of the field list (the part hook of `PivotTable.Field`) on your own element: its
 * attributes and state. With `dragAndDrop()` it is what the pointer drags and what Space grabs.
 */
export function useField<T extends PivotTableTypes = DefaultTypes>(
    field: FieldName<T>,
): UseFieldResult<T> {
    const { store } = usePivotTableContext("useField");
    // a field moved to another area mounts a new element: the focus follows it there
    const ref = React.useCallback(
        (element: HTMLElement | null) => {
            if (!element) return;
            if (store.lostField === field) {
                store.lostField = undefined;
                element.focus();
            }
            return () => {
                if (element !== element.ownerDocument.activeElement) return;
                store.lostField = field;
                queueMicrotask(() => {
                    if (store.lostField === field) store.lostField = undefined;
                });
            };
        },
        [store, field],
    );
    const [attributes, info, style] = useView(
        "useField",
        `field:${field}`,
        ({ engine, model }) =>
            [
                engine.get("field-attributes-by", { field }),
                model.get("fields").find((each) => each.name === field),
                engine.get("style-by", { part: "field", field }),
            ] as const,
    );
    return {
        state: {
            field,
            area: (attributes?.["data-area"] as AreaName) ?? "unused",
            datatype: info?.datatype,
            filtered: has(attributes, "filtered"),
            dragging: has(attributes, "dragging"),
        },
        props: {
            ...domProps(attributes),
            ...(style && { style: { ...style } }),
            ref,
        },
    };
}
