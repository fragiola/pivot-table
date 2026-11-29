import type * as React from "react";
import { useView } from "../hooks/internal";
import { domProps } from "../utils/dom-props";
import { type DivPrimitiveProps, useRenderElement } from "../utils/use-render";

/** What the field list shows: nothing of its own. */
export type AreasState = Record<never, never>;

/** The props of `PivotTable.Areas`. */
export interface AreasProps extends DivPrimitiveProps<AreasState> {
    /** the areas (`PivotTable.Area`), laid out as you like */
    children?: React.ReactNode;
}

const STATE: AreasState = {};

/** The field list: the element holding the areas (the unused fields, the rows, the columns, the values). */
export function Areas(props: AreasProps) {
    const { children, ...rest } = props;
    const attributes = useView("PivotTable.Areas", "areas", ({ engine }) =>
        engine.get("part-attributes-by", { part: "areas" }),
    );
    return useRenderElement("div", rest, {
        state: STATE,
        props: { ...domProps(attributes), children },
    });
}
