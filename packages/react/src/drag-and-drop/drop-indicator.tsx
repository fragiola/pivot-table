import type { AreaName } from "@fragiola/pivot-table";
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
}

/** The props of `DropIndicator`. */
export interface DropIndicatorProps
    extends DivPrimitiveProps<DropIndicatorState> {
    /** its area (default: the enclosing `PivotTable.Area`'s) */
    area?: AreaName | undefined;
}

/**
 * Where the drag under way would drop in an area (with `dragAndDrop()`): rendered only while the
 * drag points at a place of its area, with that place's index (`data-index`). It sets no geometry:
 * place it among the area's items yourself (its index, a CSS `order`). Hidden from assistive
 * technology (the live region announces the drag). A drag's frame renders it alone.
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
    const attributes = useView(
        "DropIndicator",
        `drop:${area}`,
        ({ engine }) => {
            const drag = (
                engine.get as (key: string) => DragState | null | undefined
            )("drag");
            return drag?.to?.area === area
                ? engine.get("part-attributes-by", {
                      part: "drop-indicator",
                      area,
                  })
                : null;
        },
    );
    if (!attributes) return null;
    return (
        <DropIndicatorElement rest={rest} area={area} attributes={attributes} />
    );
}

function DropIndicatorElement(props: {
    rest: DivPrimitiveProps<DropIndicatorState>;
    area: AreaName;
    attributes: Parameters<typeof domProps>[0];
}) {
    const { rest, area, attributes } = props;
    return useRenderElement("div", rest, {
        state: { area, index: Number(attributes?.["data-index"] ?? 0) },
        props: { ...domProps(attributes) },
    });
}
