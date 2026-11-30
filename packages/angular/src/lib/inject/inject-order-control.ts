import { computed, type Signal, untracked } from "@angular/core";
import type { Axis, Direction, Order } from "@fragiola/pivot-table";
import { injectContext, view } from "@fragiola/pivot-table-angular/internal";
import { getter, type ValueOrGetter } from "./internal";

/** What an order control shows. */
export interface OrderControlState {
    /** the axis' order now */
    readonly order: Order;
    /** the axis is ordered this control's way (by key, or by its value) */
    readonly active: boolean;
    /** the direction while active, else undefined */
    readonly direction: Direction | undefined;
}

/** What `injectOrderControl` gives: the control's state and the order commands. */
export interface InjectOrderControlResult {
    readonly state: Signal<OrderControlState>;
    /**
     * orders the axis this control's way: the other direction while it is active, else ascending
     * (`order.set`)
     */
    readonly toggle: () => void;
    /** orders the axis (`order.set`) */
    readonly set: (order: Order) => void;
}

/**
 * An axis' order on your own button (React's `useOrderControl`): by key (no `valueId`), or by a
 * value's totals. A sort button in a value's header passes its `valueId`. `axis` and `by` are
 * values or getters.
 */
export function injectOrderControl(
    axis: ValueOrGetter<Axis>,
    by: ValueOrGetter<{ readonly valueId?: string | undefined }> = {},
): InjectOrderControlResult {
    const context = injectContext("injectOrderControl");
    const axisOf = getter(axis);
    const byOf = getter(by);
    const order = view(
        context,
        ({ model }) => model.get("pivot-table-json").order[axisOf()],
    );
    let last: OrderControlState | undefined;
    const state = computed<OrderControlState>(() => {
        const { valueId } = byOf();
        const current = order();
        const active =
            valueId === undefined
                ? current.by === "key"
                : current.by === "value" && current.valueId === valueId;
        const direction = active ? current.direction : undefined;
        last =
            last?.order === current &&
            last.active === active &&
            last.direction === direction
                ? last
                : { order: current, active, direction };
        return last;
    });
    const set = (next: Order) => {
        untracked(context.instance).model.run("order.set", {
            axis: untracked(axisOf),
            order: next,
        });
    };
    return {
        state,
        toggle: () => {
            const { valueId } = untracked(byOf);
            const direction: Direction =
                untracked(state).direction === "asc" ? "desc" : "asc";
            set(
                valueId === undefined
                    ? { by: "key", direction }
                    : { by: "value", valueId, direction },
            );
        },
        set,
    };
}
