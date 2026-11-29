import type { AreaName } from "@fragiola/pivot-table";
import { h, provide } from "vue";
import { useView } from "../composables/internal";
import { AreaKey } from "../context";
import { domProps, has } from "../utils/dom-props";
import { MemoCall, memoSlot, type SlotCall } from "../utils/memo-call";
import {
    definePrimitive,
    type PivotTableComponent,
    type PrimitiveProps,
    type SlotFunction,
} from "../utils/primitive";
import { type RenderSlot, renderElement } from "../utils/render";

/** What an area shows. */
export interface AreaState {
    readonly area: AreaName;
    /** a drag would drop here (with `dragAndDrop()`) */
    readonly dropTarget: boolean;
    /** it lists no field (no value, for the values area) */
    readonly empty: boolean;
}

/** The props of `PivotTable.Area`. */
export interface AreaProps extends PrimitiveProps {
    /** which area: the fields on no axis, the rows, the columns, or the values */
    area: AreaName;
}

/** The slots of `PivotTable.Area`. */
export interface AreaSlots extends RenderSlot<AreaState> {
    /**
     * renders an item (`v-slot="{ item }"`), in order: a field's name (render a
     * `PivotTable.Field`), or for the values area a value's id (render a `PivotTable.Value`);
     * called again only for the items that change (a template's slot that reads only its scope is
     * the same for the part's life)
     */
    default?: SlotFunction<{ item: string }>;
}

/**
 * An area of the field list. It renders its slot per item, and the parts below it (a drop
 * indicator) belong to it. With `dragAndDrop()` a field is dragged between the areas.
 */
export const Area: PivotTableComponent<AreaProps, AreaSlots> = definePrimitive<
    AreaProps,
    AreaSlots
>("Area", ["area", "as"], (props, { attrs, slots }) => {
    provide(AreaKey, () => props.area);
    const call = memoSlot<{ item: string }>(slots);
    const view = useView("PivotTable.Area", ({ engine, model }) => {
        const { area } = props;
        const attributes = engine.get("area-attributes-by", { area });
        const items = model.get("area-items-by", { area });
        return {
            attributes: domProps(attributes),
            items,
            state: {
                area,
                dropTarget: has(attributes, "drop-target"),
                empty: items.length === 0,
            } satisfies AreaState,
        };
    });
    return () => {
        const { attributes, items, state } = view.value;
        const each = call() as SlotCall<Record<string, unknown>> | undefined;
        return renderElement({
            tag: "div",
            as: props.as,
            attrs,
            render: slots.render,
            state,
            props: attributes,
            children: () =>
                each &&
                items.map((item) =>
                    h(MemoCall, {
                        key: item,
                        call: each,
                        name: "item",
                        arg: item,
                    }),
                ),
        });
    };
});
