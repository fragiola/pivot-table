import type { Axis, KeyPath } from "@fragiola/pivot-table";
import * as React from "react";
import { usePivotTableContext } from "../context";
import { domProps, has, type PartProps } from "../utils/dom-props";
import { useView } from "./internal";

/** What a group's collapse toggle shows. */
export interface GroupToggleState {
    readonly collapsed: boolean;
}

/** What `useGroupToggle` gives: the toggle's state, its element's props, and the toggle. */
export interface UseGroupToggleResult {
    readonly state: GroupToggleState;
    /** `aria-expanded`, its part attributes, `tabIndex` -1 and the click: spread them on a `button` */
    readonly props: PartProps & {
        readonly onClick: (event: React.MouseEvent) => void;
    };
    /** collapses or expands the group (`group.toggle`) */
    readonly toggle: () => void;
}

/**
 * A group header's collapse toggle on your own button (inside its `PivotTable.HeaderCell`): one tab
 * stop for the table, so the toggle is reached through its header cell (Enter or Space there), and
 * a click runs `group.toggle`. Its name and icon are yours.
 */
export function useGroupToggle(group: {
    axis: Axis;
    key: KeyPath;
}): UseGroupToggleResult {
    const { axis, key } = group;
    const { model } = usePivotTableContext("useGroupToggle");
    const id = JSON.stringify(key);
    const attributes = useView(
        "useGroupToggle",
        `toggle:${axis}:${id}`,
        ({ engine }) => engine.get("toggle-attributes-by", { axis, key }),
    );
    // biome-ignore lint/correctness/useExhaustiveDependencies: the key is read by its value
    const toggle = React.useCallback(() => {
        model.run("group.toggle", { axis, key: [...key] });
    }, [model, axis, id]);
    return {
        state: { collapsed: has(attributes, "collapsed") },
        props: { ...domProps(attributes), onClick: toggle },
        toggle,
    };
}
