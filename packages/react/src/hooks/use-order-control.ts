import type { Axis, Direction, Order } from "@fragiola/pivot-table";
import * as React from "react";
import { usePivotTableContext } from "../context";
import { useView } from "./internal";

/** What an order control shows. */
export interface OrderControlState {
    /** the axis' order now */
    readonly order: Order;
    /** the axis is ordered this control's way (by key, or by its value) */
    readonly active: boolean;
    /** the direction while active, else undefined */
    readonly direction: Direction | undefined;
}

/** What `useOrderControl` gives: the control's state and the order commands. */
export interface UseOrderControlResult {
    readonly state: OrderControlState;
    /**
     * orders the axis this control's way: the other direction while it is active, else ascending
     * (`order.set`)
     */
    readonly toggle: () => void;
    /** orders the axis (`order.set`) */
    readonly set: (order: Order) => void;
}

/**
 * An axis' order on your own button: by key (no `valueId`), or by a value's totals. A sort
 * button in a value's header passes its `valueId`.
 */
export function useOrderControl(
    axis: Axis,
    by: { valueId?: string | undefined } = {},
): UseOrderControlResult {
    const { model } = usePivotTableContext("useOrderControl");
    const { valueId } = by;
    const order = useView(
        "useOrderControl",
        `order:${axis}`,
        ({ model }) => model.get("pivot-table-json").order[axis],
    );
    const active =
        valueId === undefined
            ? order.by === "key"
            : order.by === "value" && order.valueId === valueId;
    const set = React.useCallback(
        (next: Order) => {
            model.run("order.set", { axis, order: next });
        },
        [model, axis],
    );
    const direction: Direction =
        active && order.direction === "asc" ? "desc" : "asc";
    const toggle = React.useCallback(() => {
        set(
            valueId === undefined
                ? { by: "key", direction }
                : { by: "value", valueId, direction },
        );
    }, [set, valueId, direction]);
    return {
        state: {
            order,
            active,
            direction: active ? order.direction : undefined,
        },
        toggle,
        set,
    };
}
