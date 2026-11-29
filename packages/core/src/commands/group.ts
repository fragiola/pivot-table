// Expand and collapse (D3): a group of an axis collapsed shows one line, its subtotal. The grand
// total and a leaf cannot be collapsed (refused); collapsing a group the grouping does not have is
// `not_found`. Collapsed groups are key paths in the document, so they outlive a filter or a new
// record set that hides them for a while.
import { findNode, keyPathOf } from "../compute/build-trie";
import { keyOf } from "../document/key-path";
import { axisSchema, keyPathSchema } from "../document/pivot-table-schema";
import type { Axis, KeyPath } from "../document/pivot-table-types";
import { bool, index, obj } from "../schema/schema-builders";
import { freeze } from "../state/store";
import type { ModelCore } from "./define";
import { defineCommand, fail, ok, setDocument, withAxis } from "./define";

const collapsedResult = obj({ collapsed: bool() });
const countResult = obj({ count: index() });

/** Sets an axis' collapsed groups. */
const setCollapsed = (
    core: ModelCore,
    axis: Axis,
    keys: readonly KeyPath[],
) => {
    const { collapsed } = core.store.state.document;
    setDocument(core, { collapsed: withAxis(collapsed, axis, freeze(keys)) });
};

/** Collapses or expands one group, after the rules. */
function collapse(
    core: ModelCore,
    axis: Axis,
    key: KeyPath,
    collapsed: boolean | undefined,
) {
    const keys = core.store.state.document.collapsed[axis];
    const id = keyOf(key);
    const at = keys.findIndex((each) => keyOf(each) === id);
    const target = collapsed ?? at < 0;
    if (target === at >= 0) return ok({ collapsed: target });
    if (target) {
        if (key.length === 0) {
            return fail(
                "refused",
                "the grand total cannot be collapsed",
                "/key",
            );
        }
        if (key.length >= core.store.state.document[axis].length) {
            return fail("refused", "a leaf group cannot be collapsed", "/key");
        }
        if (findNode(core.computation.trie(axis), key) < 0) {
            return fail("not_found", `no group ${id} on the ${axis}`, "/key");
        }
        setCollapsed(core, axis, [...keys, freeze([...key])]);
    } else {
        setCollapsed(
            core,
            axis,
            keys.filter((_, i) => i !== at),
        );
    }
    return ok({ collapsed: target });
}

export const groupToggle = defineCommand({
    name: "group.toggle",
    description:
        "Collapses a group of an axis (given by its key path from the axis root), or expands it when it is collapsed.",
    payloadSchema: obj({ axis: axisSchema, key: keyPathSchema }),
    resultSchema: collapsedResult,
    reduce: ({ axis, key }, core) => collapse(core, axis, key, undefined),
});

export const groupSetCollapsed = defineCommand({
    name: "group.set-collapsed",
    description: "Collapses or expands a group of an axis.",
    payloadSchema: obj({
        axis: axisSchema,
        key: keyPathSchema,
        collapsed: bool(),
    }),
    resultSchema: collapsedResult,
    reduce: ({ axis, key, collapsed }, core) =>
        collapse(core, axis, key, collapsed),
});

export const groupsCollapseAll = defineCommand({
    name: "groups.collapse-all",
    description:
        "Collapses every group of an axis at a level (0 for the first field), or at every level when none is given. A level of leaves is refused.",
    payloadSchema: obj({ axis: axisSchema, level: index() }, ["level"]),
    resultSchema: countResult,
    reduce({ axis, level }, core) {
        const fields = core.store.state.document[axis].length;
        if (level !== undefined && level >= fields - 1) {
            return fail(
                "refused",
                "a level of leaves cannot be collapsed",
                "/level",
            );
        }
        const trie = core.computation.trie(axis);
        const keys = [...core.store.state.document.collapsed[axis]];
        const seen = new Set(keys.map(keyOf));
        for (let node = 1; node < trie.parent.length; node++) {
            const depth = trie.depth[node] as number;
            if (
                depth < fields &&
                (level === undefined || depth === level + 1)
            ) {
                const key = keyPathOf(trie, node);
                if (!seen.has(keyOf(key))) keys.push(key);
            }
        }
        if (keys.length > seen.size) setCollapsed(core, axis, keys);
        return ok({ count: keys.length - seen.size });
    },
});

export const groupsExpandAll = defineCommand({
    name: "groups.expand-all",
    description: "Expands every group of an axis.",
    payloadSchema: obj({ axis: axisSchema }),
    resultSchema: countResult,
    reduce({ axis }, core) {
        const count = core.store.state.document.collapsed[axis].length;
        if (count > 0) setCollapsed(core, axis, []);
        return ok({ count });
    },
});
