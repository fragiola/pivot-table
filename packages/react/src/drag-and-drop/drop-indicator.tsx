import type {
    AreaName,
    PartAttributes,
    StructuralStyle,
} from "@fragiola/pivot-table";
import type { DragState } from "@fragiola/pivot-table/drag-and-drop";
import * as React from "react";
import { AreaContext } from "../context";
import { useView } from "../hooks/internal";
import { domProps } from "../utils/dom-props";
import { type DivPrimitiveProps, useRenderElement } from "../utils/use-render";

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

/** The props of `DropIndicator`. */
export interface DropIndicatorProps
    extends DivPrimitiveProps<DropIndicatorState> {
    /** its area (default: the enclosing `PivotTable.Area`'s) */
    area?: AreaName | undefined;
}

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
export function DropIndicator(props: DropIndicatorProps) {
    const { area: areaProp, ...rest } = props;
    const enclosing = React.useContext(AreaContext);
    const area = areaProp ?? enclosing;
    if (area === undefined) {
        throw new Error(
            "DropIndicator needs an area: inside PivotTable.Area, or its area prop",
        );
    }
    const view = useView("DropIndicator", `drop:${area}`, ({ engine }) => {
        const drag = (
            engine.get as (key: string) => DragState | null | undefined
        )("drag");
        return drag?.to?.area === area
            ? ([
                  engine.get("part-attributes-by", {
                      part: "drop-indicator",
                      area,
                  }),
                  engine.get("style-by", { part: "drop-indicator", area }),
              ] as const)
            : null;
    });
    if (!view) return null;
    return (
        <DropIndicatorElement
            rest={rest}
            area={area}
            attributes={view[0]}
            line={view[1]}
        />
    );
}

function DropIndicatorElement(props: {
    rest: DivPrimitiveProps<DropIndicatorState>;
    area: AreaName;
    attributes: PartAttributes;
    line: StructuralStyle | undefined;
}) {
    const { rest, area, attributes, line } = props;
    const { style } = rest;
    return useRenderElement(
        "div",
        {
            ...rest,
            // the line's geometry, the app's own style merged over it
            style: (state: DropIndicatorState) => ({
                ...line,
                ...(typeof style === "function" ? style(state) : style),
            }),
        },
        {
            state: {
                area,
                index: Number(attributes["data-index"] ?? 0),
                orientation: attributes["data-orientation"],
            },
            props: { ...domProps(attributes) },
        },
    );
}
