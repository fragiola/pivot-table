import { useView } from "../composables/internal";
import { domProps } from "../utils/dom-props";
import {
    definePrimitive,
    type PivotTableComponent,
    type PrimitiveProps,
    type SlotFunction,
} from "../utils/primitive";
import { type RenderSlot, renderElement } from "../utils/render";

/** What the corner shows: nothing of its own. */
export type CornerState = Record<never, never>;

/** The props of `PivotTable.Corner`. */
export type CornerProps = PrimitiveProps;

/** The slots of `PivotTable.Corner`. */
export interface CornerSlots extends RenderSlot<CornerState> {
    /** its content (the row fields' labels, a toolbar: yours) */
    default?: SlotFunction<CornerState>;
}

const STATE: CornerState = {};

/**
 * The corner (a `td`) above the row headers and before the column headers, spanning the head's
 * rows and the header columns. It is no stop of the keyboard.
 */
export const Corner: PivotTableComponent<CornerProps, CornerSlots> =
    definePrimitive<CornerProps, CornerSlots>(
        "Corner",
        ["as"],
        (props, { attrs, slots }) => {
            const view = useView("PivotTable.Corner", ({ engine }) => ({
                attributes: domProps(
                    engine.get("part-attributes-by", { part: "corner" }),
                ),
                style: engine.get("style-by", { part: "corner" }),
            }));
            return () =>
                renderElement({
                    tag: "td",
                    as: props.as,
                    attrs,
                    render: slots.render,
                    state: STATE,
                    props: view.value.attributes,
                    style: view.value.style,
                    children: () => slots.default?.(STATE),
                });
        },
    );
