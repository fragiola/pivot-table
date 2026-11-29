import type * as React from "react";
import { useView } from "../hooks/internal";
import { domProps } from "../utils/dom-props";
import {
    type SectionPrimitiveProps,
    useRenderElement,
} from "../utils/use-render";

/** What the body shows: nothing of its own. */
export type BodyState = Record<never, never>;

/** The props of `PivotTable.Body`. */
export interface BodyProps extends SectionPrimitiveProps<BodyState> {
    /** its rows (`PivotTable.Rows`) */
    children?: React.ReactNode;
}

const STATE: BodyState = {};

/** The table's body (a `tbody`): a row per visible row line. */
export function Body(props: BodyProps) {
    const { children, ...rest } = props;
    const attributes = useView("PivotTable.Body", "body", ({ engine }) =>
        engine.get("part-attributes-by", { part: "body" }),
    );
    return useRenderElement("tbody", rest, {
        state: STATE,
        props: { ...domProps(attributes), children },
    });
}
