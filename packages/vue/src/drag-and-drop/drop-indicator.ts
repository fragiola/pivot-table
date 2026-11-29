import type { AreaName } from "@fragiola/pivot-table";
import type { DragState } from "@fragiola/pivot-table/drag-and-drop";
import { inject } from "vue";
import { useView } from "../composables/internal";
import { AreaKey } from "../context";
import { domProps } from "../utils/dom-props";
import {
    definePrimitive,
    type PivotTableComponent,
    type PrimitiveProps,
} from "../utils/primitive";
import { type RenderSlot, renderElement } from "../utils/render";

/** Where the drag under way would drop in the indicator's area. */
export interface DropIndicatorState {
    readonly area: AreaName;
    /** the index the field would take among the area's items */
    readonly index: number;
}

/** The props of `DropIndicator` (from `@fragiola/pivot-table-vue/drag-and-drop`). */
export interface DropIndicatorProps extends PrimitiveProps {
    /** its area (default: the enclosing `PivotTable.Area`'s) */
    area?: AreaName | undefined;
}

/** The slots of `DropIndicator`. */
export type DropIndicatorSlots = RenderSlot<DropIndicatorState>;

/**
 * Where the drag under way would drop in an area (with `dragAndDrop()`): rendered only while the
 * drag points at a place of its area, with that place's index (`data-index`). It sets no geometry:
 * place it among the area's items yourself (its index, a CSS `order`). Hidden from assistive
 * technology (the live region announces the drag). A drag's frame renders it alone.
 */
export const DropIndicator: PivotTableComponent<
    DropIndicatorProps,
    DropIndicatorSlots
> = definePrimitive<DropIndicatorProps, DropIndicatorSlots>(
    "DropIndicator",
    ["area", "as"],
    (props, { attrs, slots }) => {
        const enclosing = inject(AreaKey, null);
        const areaOf = () => {
            const area = props.area ?? enclosing?.();
            if (area === undefined) {
                throw new Error(
                    "DropIndicator needs an area: inside PivotTable.Area, or its area prop",
                );
            }
            return area;
        };
        areaOf();
        const view = useView("DropIndicator", ({ engine }) => {
            const area = areaOf();
            const drag = (
                engine.get as (key: string) => DragState | null | undefined
            )("drag");
            if (drag?.to?.area !== area) return null;
            const attributes = engine.get("part-attributes-by", {
                part: "drop-indicator",
                area,
            });
            return {
                attributes: domProps(attributes),
                state: {
                    area,
                    index: Number(attributes["data-index"] ?? 0),
                } satisfies DropIndicatorState,
            };
        });
        return () => {
            const current = view.value;
            return current
                ? renderElement({
                      tag: "div",
                      as: props.as,
                      attrs,
                      render: slots.render,
                      state: current.state,
                      props: current.attributes,
                  })
                : null;
        };
    },
);
