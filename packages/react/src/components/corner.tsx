import type * as React from "react";
import { useView } from "../hooks/internal";
import { domProps } from "../utils/dom-props";
import { type CellPrimitiveProps, useRenderElement } from "../utils/use-render";

/** What the corner shows: nothing of its own. */
export type CornerState = Record<never, never>;

/** The props of `PivotTable.Corner`. */
export interface CornerProps extends CellPrimitiveProps<CornerState> {
    /** its content (the row fields' labels, a toolbar: yours) */
    children?: React.ReactNode;
}

const STATE: CornerState = {};

/**
 * The corner (a `td`) above the row headers and before the column headers, spanning the head's
 * rows and the header columns. It is no stop of the keyboard.
 */
export function Corner(props: CornerProps) {
    const { children, ...rest } = props;
    const [attributes, style] = useView(
        "PivotTable.Corner",
        "corner",
        ({ engine }) =>
            [
                engine.get("part-attributes-by", { part: "corner" }),
                engine.get("style-by", { part: "corner" }),
            ] as const,
    );
    return useRenderElement("td", rest, {
        state: STATE,
        props: { ...domProps(attributes), children },
        style: style && { ...style },
    });
}
