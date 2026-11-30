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
    /**
     * the line's own orientation: `"vertical"` across items side by side, `"horizontal"` along a
     * list that stacks them (none in the unused area, which it covers)
     */
    readonly orientation: "horizontal" | "vertical" | undefined;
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
 * drag points at a place of its area, with that place's index (`data-index`) and the line's
 * orientation (`data-orientation`). The core places it (D14): `position: absolute` in the gap
 * before the item the field would come before, after the last item, or at the start of an empty
 * area, from the rects measured when the drag started. Render it inside its `PivotTable.Area`,
 * which you position (`position: relative`), and give the line its thickness; your `style` merges
 * over the geometry. Hidden from assistive technology (the live region announces the drag). A
 * drag's frame renders it alone, and only when the place changes.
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
                line: engine.get("style-by", { part: "drop-indicator", area }),
                state: {
                    area,
                    index: Number(attributes["data-index"] ?? 0),
                    orientation: attributes["data-orientation"],
                } satisfies DropIndicatorState,
            };
        });
        return () => {
            const current = view.value;
            return current
                ? renderElement({
                      tag: "div",
                      as: props.as,
                      // the line's geometry, the app's own style merged over it
                      attrs: { ...attrs, style: [current.line, attrs.style] },
                      render: slots.render,
                      state: current.state,
                      props: current.attributes,
                  })
                : null;
        };
    },
);
