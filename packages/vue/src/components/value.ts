import type { DefaultTypes, PivotTableTypes } from "@fragiola/pivot-table";
import { useValue, type ValueState } from "../composables/use-value";
import {
    definePrimitive,
    type PivotTableComponent,
    type PrimitiveProps,
    type SlotFunction,
} from "../utils/primitive";
import { type RenderSlot, renderElement } from "../utils/render";

/** The props of `PivotTable.Value`. */
export interface ValueProps extends PrimitiveProps {
    valueId: string;
}

/** The slots of `PivotTable.Value`. */
export interface ValueSlots<T extends PivotTableTypes = DefaultTypes>
    extends RenderSlot<ValueState<T>> {
    /** its content (its label, its aggregator picker: yours, wired by `useValueControls`) */
    default?: SlotFunction<ValueState<T>>;
}

/** A value in the values area (`<PivotTable.Area area="values">`'s slot gives its id). */
export const Value: PivotTableComponent<ValueProps, ValueSlots> =
    definePrimitive<ValueProps, ValueSlots>(
        "Value",
        ["valueId", "as"],
        (props, { attrs, slots }) => {
            const { state, props: own } = useValue(() => props.valueId);
            return () =>
                renderElement({
                    tag: "div",
                    as: props.as,
                    attrs,
                    render: slots.render,
                    state: state.value,
                    props: own.value,
                    children: () => slots.default?.(state.value),
                });
        },
    );
