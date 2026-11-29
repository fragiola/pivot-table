import type { Axis, Direction, Order } from "@fragiola/pivot-table";
import {
    type ComputedRef,
    computed,
    type MaybeRefOrGetter,
    toValue,
} from "vue";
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
    readonly state: ComputedRef<OrderControlState>;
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
 * button in a value's header passes its `valueId`. `axis` and `by` are values, refs or getters.
 */
export function useOrderControl(
    axis: MaybeRefOrGetter<Axis>,
    by: MaybeRefOrGetter<{ valueId?: string | undefined }> = {},
): UseOrderControlResult {
    const { model } = usePivotTableContext("useOrderControl");
    const order = useView(
        "useOrderControl",
        ({ model }) => model.get("pivot-table-json").order[toValue(axis)],
    );
    const state = computed<OrderControlState>((last) => {
        const { valueId } = toValue(by);
        const current = order.value;
        const active =
            valueId === undefined
                ? current.by === "key"
                : current.by === "value" && current.valueId === valueId;
        const direction = active ? current.direction : undefined;
        return last?.order === current &&
            last.active === active &&
            last.direction === direction
            ? last
            : { order: current, active, direction };
    });
    const set = (next: Order) => {
        model.run("order.set", { axis: toValue(axis), order: next });
    };
    return {
        state,
        toggle: () => {
            const { valueId } = toValue(by);
            const direction: Direction =
                state.value.direction === "asc" ? "desc" : "asc";
            set(
                valueId === undefined
                    ? { by: "key", direction }
                    : { by: "value", valueId, direction },
            );
        },
        set,
    };
}
