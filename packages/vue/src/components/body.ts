import { useView } from "../composables/internal";
import { domProps } from "../utils/dom-props";
import {
    definePrimitive,
    type PivotTableComponent,
    type PrimitiveProps,
    type SlotFunction,
} from "../utils/primitive";
import { type RenderSlot, renderElement } from "../utils/render";

/** What the body shows: nothing of its own. */
export type BodyState = Record<never, never>;

/** The props of `PivotTable.Body`. */
export type BodyProps = PrimitiveProps;

/** The slots of `PivotTable.Body`. */
export interface BodySlots extends RenderSlot<BodyState> {
    /** its rows (`PivotTable.Rows`) */
    default?: SlotFunction<BodyState>;
}

const STATE: BodyState = {};

/** The table's body (a `tbody`): a row per visible row line. */
export const Body: PivotTableComponent<BodyProps, BodySlots> = definePrimitive<
    BodyProps,
    BodySlots
>("Body", ["as"], (props, { attrs, slots }) => {
    const attributes = useView("PivotTable.Body", ({ engine }) =>
        domProps(engine.get("part-attributes-by", { part: "body" })),
    );
    return () =>
        renderElement({
            tag: "tbody",
            as: props.as,
            attrs,
            render: slots.render,
            state: STATE,
            props: attributes.value,
            children: () => slots.default?.(STATE),
        });
});
