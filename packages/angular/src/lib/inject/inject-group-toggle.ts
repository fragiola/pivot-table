import { computed, type Signal, untracked } from "@angular/core";
import type { Axis, KeyPath } from "@fragiola/pivot-table";
import {
    type Attributes,
    has,
    injectContext,
    type PivotTableContext,
    present,
    view,
} from "@fragiola/pivot-table-angular/internal";
import { getter, type ValueOrGetter } from "./internal";

/** The group a collapse toggle is for: a header's axis and key (a `HeaderCellState` is one). */
export interface ToggleGroup {
    readonly axis: Axis;
    readonly key: KeyPath;
}

/** What a group's collapse toggle shows. */
export interface GroupToggleState {
    readonly collapsed: boolean;
}

/** What `injectGroupToggle` gives: the toggle's state, its element's attributes, and the toggle. */
export interface InjectGroupToggleResult {
    readonly state: Signal<GroupToggleState>;
    /** `aria-expanded`, its part attributes and `tabindex` -1, as the element takes them */
    readonly props: Signal<Attributes>;
    /** collapses or expands the group (`group.toggle`) */
    readonly toggle: () => void;
}

/** @internal a toggle's attributes and its command: what `[pivotTableGroupToggle]` keeps */
export function groupToggleView(
    context: PivotTableContext,
    group: () => ToggleGroup,
): InjectGroupToggleResult {
    const snapshot = view(context, ({ engine }) => {
        const { axis, key } = group();
        return present(engine.get("toggle-attributes-by", { axis, key }));
    });
    return {
        state: computed(() => ({ collapsed: has(snapshot(), "collapsed") })),
        props: snapshot,
        toggle: () => {
            const { axis, key } = untracked(group);
            untracked(context.instance).model.run("group.toggle", {
                axis,
                key: [...key],
            });
        },
    };
}

/**
 * A group header's collapse toggle (React's `useGroupToggle`) for a component of yours; on your own
 * button, `[pivotTableGroupToggle]` keeps its attributes and runs it on a click. One tab stop for
 * the table: the toggle is reached through its header cell (Enter or Space there). Its name and
 * icon are yours. `group` is a value or a getter.
 */
export function injectGroupToggle(
    group: ValueOrGetter<ToggleGroup>,
): InjectGroupToggleResult {
    return groupToggleView(injectContext("injectGroupToggle"), getter(group));
}
