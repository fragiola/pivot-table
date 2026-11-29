import type { DefaultTypes, PivotTableTypes } from "@fragiola/pivot-table";
import type * as React from "react";
import { useValue, type ValueState } from "../hooks/use-value";
import { type DivPrimitiveProps, useRenderElement } from "../utils/use-render";

/** The props of `PivotTable.Value`. */
export interface ValueProps<T extends PivotTableTypes = DefaultTypes>
    extends DivPrimitiveProps<ValueState<T>> {
    valueId: string;
    /** its content (its label, its aggregator picker: yours, wired by `useValueControls`) */
    children?: React.ReactNode;
}

/** A value in the values area (`PivotTable.Area area="values"`'s children function gives its id). */
export function Value<T extends PivotTableTypes = DefaultTypes>(
    props: ValueProps<T>,
) {
    const { valueId, children, ...rest } = props;
    const { state, props: own } = useValue<T>(valueId);
    return useRenderElement("div", rest, {
        state,
        props: { ...own, children },
    });
}
