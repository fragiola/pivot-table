import { useView } from "../composables/internal";
import { domProps } from "../utils/dom-props";
import {
    definePrimitive,
    type PivotTableComponent,
    type PrimitiveProps,
    type SlotFunction,
} from "../utils/primitive";
import { type RenderSlot, renderElement } from "../utils/render";

/** What the head shows: nothing of its own. */
export type HeadState = Record<never, never>;

/** The props of `PivotTable.Head`. */
export type HeadProps = PrimitiveProps;

/** The slots of `PivotTable.Head`. */
export interface HeadSlots extends RenderSlot<HeadState> {
    /** its rows (`PivotTable.Cols`) */
    default?: SlotFunction<HeadState>;
}

const STATE: HeadState = {};

/** The table's head (a `thead`): the column headers' rows, sticky over a virtual window. */
export const Head: PivotTableComponent<HeadProps, HeadSlots> = definePrimitive<
    HeadProps,
    HeadSlots
>("Head", ["as"], (props, { attrs, slots }) => {
    const view = useView("PivotTable.Head", ({ engine }) => ({
        attributes: domProps(
            engine.get("part-attributes-by", { part: "head" }),
        ),
        style: engine.get("style-by", { part: "head" }),
    }));
    return () =>
        renderElement({
            tag: "thead",
            as: props.as,
            attrs,
            render: slots.render,
            state: STATE,
            props: view.value.attributes,
            style: view.value.style,
            children: () => slots.default?.(STATE),
        });
});
