import type { AreaName, StructuralStyle } from "@fragiola/pivot-table";
import type { DragState } from "@fragiola/pivot-table/drag-and-drop";
import { computed } from "vue";
import { useView } from "../composables/internal";
import { usePivotTableContext } from "../context";
import { domProps } from "../utils/dom-props";
import { share } from "../utils/equal";
import {
    definePrimitive,
    type PivotTableComponent,
    type PrimitiveProps,
    type SlotFunction,
} from "../utils/primitive";
import { type RenderSlot, renderElement } from "../utils/render";

/** What the drag preview shows: the field dragged. */
export interface DragPreviewState {
    /** the field dragged */
    readonly field: string;
    /** the area it comes from */
    readonly from: AreaName;
}

/** The props of `DragPreview` (from `@fragiola/pivot-table-vue/drag-and-drop`). */
export type DragPreviewProps = PrimitiveProps;

/** The slots of `DragPreview`: its content, given the field dragged. */
export interface DragPreviewSlots extends RenderSlot<DragPreviewState> {
    /** what follows the pointer (the field's chip) */
    default?: SlotFunction<DragPreviewState>;
}

/**
 * What follows the pointer during a pointer drag (with `dragAndDrop()`, D14): rendered only while
 * a field is dragged by pointer (a keyboard drag has none), its default slot given the field
 * (`v-slot="{ field }"`; `data-field`, `data-area`). The core places it: `position: fixed` and a
 * `transform` that keeps the point where the field was pressed under the pointer, moved once an
 * animation frame, and `pointer-events: none`. It alone hears the pointer: a move renders nothing
 * else. Render it inside the root, outside any transformed ancestor (which `position: fixed` would
 * follow). Hidden from assistive technology (the live region announces the drag).
 */
export const DragPreview: PivotTableComponent<
    DragPreviewProps,
    DragPreviewSlots
> = definePrimitive<DragPreviewProps, DragPreviewSlots>(
    "DragPreview",
    ["as"],
    (props, { attrs, slots }) => {
        const context = usePivotTableContext("DragPreview");
        const view = useView(
            "DragPreview",
            ({ engine }) => {
                const drag = (
                    engine.get as (key: string) => DragState | null | undefined
                )("drag");
                if (!drag || drag.keyboard) return null;
                return {
                    attributes: domProps(
                        engine.get("part-attributes-by", {
                            part: "drag-preview",
                        }),
                    ),
                    state: {
                        field: drag.field,
                        from: drag.from,
                    } satisfies DragPreviewState,
                };
            },
            context,
        );
        // the root's changes and the preview's own channel (the pointer, once a frame)
        const style = computed<StructuralStyle | undefined>((last) => {
            context.store.version();
            context.store.preview.version();
            return share(
                last,
                context.engine.get("style-by", { part: "drag-preview" }),
            );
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
                      style: style.value,
                      children: () => slots.default?.(current.state),
                  })
                : null;
        };
    },
);
