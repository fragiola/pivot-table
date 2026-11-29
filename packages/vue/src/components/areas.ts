import { useView } from "../composables/internal";
import { domProps } from "../utils/dom-props";
import {
    definePrimitive,
    type PivotTableComponent,
    type PrimitiveProps,
    type SlotFunction,
} from "../utils/primitive";
import { type RenderSlot, renderElement } from "../utils/render";

/** What the field list shows: nothing of its own. */
export type AreasState = Record<never, never>;

/** The props of `PivotTable.Areas`. */
export type AreasProps = PrimitiveProps;

/** The slots of `PivotTable.Areas`. */
export interface AreasSlots extends RenderSlot<AreasState> {
    /** the areas (`PivotTable.Area`), laid out as you like */
    default?: SlotFunction<AreasState>;
}

const STATE: AreasState = {};

/** The field list: the element holding the areas (the unused fields, the rows, the columns, the values). */
export const Areas: PivotTableComponent<AreasProps, AreasSlots> =
    definePrimitive<AreasProps, AreasSlots>(
        "Areas",
        ["as"],
        (props, { attrs, slots }) => {
            const attributes = useView("PivotTable.Areas", ({ engine }) =>
                domProps(engine.get("part-attributes-by", { part: "areas" })),
            );
            return () =>
                renderElement({
                    tag: "div",
                    as: props.as,
                    attrs,
                    render: slots.render,
                    state: STATE,
                    props: attributes.value,
                    children: () => slots.default?.(STATE),
                });
        },
    );
