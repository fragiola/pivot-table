import type * as React from "react";
import { useView } from "../hooks/internal";
import { domProps } from "../utils/dom-props";
import {
    type SectionPrimitiveProps,
    useRenderElement,
} from "../utils/use-render";

/** What the head shows: nothing of its own. */
export type HeadState = Record<never, never>;

/** The props of `PivotTable.Head`. */
export interface HeadProps extends SectionPrimitiveProps<HeadState> {
    /** its rows (`PivotTable.Cols`) */
    children?: React.ReactNode;
}

const STATE: HeadState = {};

/** The table's head (a `thead`): the column headers' rows, sticky over a virtual window. */
export function Head(props: HeadProps) {
    const { children, ...rest } = props;
    const [attributes, style] = useView(
        "PivotTable.Head",
        "head",
        ({ engine }) =>
            [
                engine.get("part-attributes-by", { part: "head" }),
                engine.get("style-by", { part: "head" }),
            ] as const,
    );
    return useRenderElement("thead", rest, {
        state: STATE,
        props: { ...domProps(attributes), children },
        style: style && { ...style },
    });
}
