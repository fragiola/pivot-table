import type { Axis, KeyPath } from "@fragiola/pivot-table";
import {
    type ComputedRef,
    computed,
    type MaybeRefOrGetter,
    toValue,
} from "vue";
import { usePivotTableContext } from "../context";
import { domProps, has, type PartProps } from "../utils/dom-props";
import { useView } from "./internal";

/** What a group's collapse toggle shows. */
export interface GroupToggleState {
    readonly collapsed: boolean;
}

/** What `useGroupToggle` gives: the toggle's state, its element's props, and the toggle. */
export interface UseGroupToggleResult {
    readonly state: ComputedRef<GroupToggleState>;
    /** `aria-expanded`, its part attributes, `tabindex` -1 and the click: `v-bind` them on a `button` */
    readonly props: ComputedRef<PartProps & { readonly onClick: () => void }>;
    /** collapses or expands the group (`group.toggle`) */
    readonly toggle: () => void;
}

/**
 * A group header's collapse toggle on your own button (inside its `PivotTable.HeaderCell`): one tab
 * stop for the table, so the toggle is reached through its header cell (Enter or Space there), and
 * a click runs `group.toggle`. Its name and icon are yours. `group` is a value, a ref or a getter.
 */
export function useGroupToggle(
    group: MaybeRefOrGetter<{ axis: Axis; key: KeyPath }>,
): UseGroupToggleResult {
    const { model } = usePivotTableContext("useGroupToggle");
    const attributes = useView("useGroupToggle", ({ engine }) => {
        const { axis, key } = toValue(group);
        return domProps(engine.get("toggle-attributes-by", { axis, key }));
    });
    const toggle = () => {
        const { axis, key } = toValue(group);
        model.run("group.toggle", { axis, key: [...key] });
    };
    return {
        state: computed(() => ({
            collapsed: has(attributes.value, "collapsed"),
        })),
        props: computed(() => ({ ...attributes.value, onClick: toggle })),
        toggle,
    };
}
