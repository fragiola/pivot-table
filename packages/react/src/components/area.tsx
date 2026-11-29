import type { AreaName } from "@fragiola/pivot-table";
import type * as React from "react";
import { AreaContext } from "../context";
import { useView } from "../hooks/internal";
import { domProps, has } from "../utils/dom-props";
import { MemoCall } from "../utils/memo-call";
import { type DivPrimitiveProps, useRenderElement } from "../utils/use-render";

/** What an area shows. */
export interface AreaState {
    readonly area: AreaName;
    /** a drag would drop here (with `dragAndDrop()`) */
    readonly dropTarget: boolean;
    /** it lists no field (no value, for the values area) */
    readonly empty: boolean;
}

/** The props of `PivotTable.Area`. */
export interface AreaProps extends DivPrimitiveProps<AreaState> {
    /** which area: the fields on no axis, the rows, the columns, or the values */
    area: AreaName;
    /**
     * called per item, in order: a field's name (render a `PivotTable.Field`), or for the values
     * area a value's id (render a `PivotTable.Value`). A stable function (`useCallback`, a module
     * function) is called only for the items that change
     */
    children?: ((item: string) => React.ReactNode) | undefined;
}

/**
 * An area of the field list. It calls its children function per item, and the parts below it
 * (a drop indicator) belong to it. With `dragAndDrop()` a field is dragged between the areas.
 */
export function Area(props: AreaProps) {
    const { area, children, ...rest } = props;
    const [attributes, items] = useView(
        "PivotTable.Area",
        `area:${area}`,
        ({ engine, model }) =>
            [
                engine.get("area-attributes-by", { area }),
                model.get("area-items-by", { area }),
            ] as const,
    );
    const state: AreaState = {
        area,
        dropTarget: has(attributes, "drop-target"),
        empty: items.length === 0,
    };
    const element = useRenderElement("div", rest, {
        state,
        props: {
            ...domProps(attributes),
            children:
                children &&
                items.map((item) => (
                    <MemoCall key={item} render={children} arg={item} />
                )),
        },
    });
    return <AreaContext.Provider value={area}>{element}</AreaContext.Provider>;
}
