// Stage 2b of the computation, the grouping (D4): one pass over the kept records builds an axis'
// trie of codes. Node 0 is the axis root (the grand total), an inner node is a group (its
// subtotal), a node at the axis' depth a leaf; each kept record is assigned its leaf.
import type { KeyPath } from "../document/pivot-table-types";
import type { Scalar } from "../document/scalar";
import {
    type FieldColumn,
    fieldColumn,
    type RecordIndex,
} from "../fields/index-records";
import { weakSlot } from "./memo";
import { WORK } from "./work";

/** An axis' groups as a trie of codes, its nodes in flat arrays. */
export interface Trie {
    /** the axis' fields, root to leaf */
    readonly fields: readonly FieldColumn[];
    /** node → its parent (-1 for the root) */
    readonly parent: readonly number[];
    /** node → its code in its level's field (-1 for the root) */
    readonly code: readonly number[];
    /** node → its depth (0 for the root) */
    readonly depth: readonly number[];
    /** node → its children, in the order they were met */
    readonly children: readonly (readonly number[])[];
    /** node → child by code */
    readonly childByCode: readonly ReadonlyMap<number, number>[];
    /** kept record (its index in the kept list) → its leaf */
    readonly leafOf: Int32Array;
}

/** Builds an axis' trie over the kept records. */
export function buildTrie(
    index: RecordIndex,
    kept: Int32Array,
    names: readonly string[],
): Trie {
    WORK.group++;
    const fields = names.map((name) => fieldColumn(index, name));
    const parent = [-1];
    const code = [-1];
    const depth = [0];
    const children: number[][] = [[]];
    const childByCode: Map<number, number>[] = [new Map()];
    const leafOf = new Int32Array(kept.length);
    for (let j = 0; j < kept.length; j++) {
        const record = kept[j] as number;
        let node = 0;
        for (let level = 0; level < fields.length; level++) {
            const c = (fields[level] as FieldColumn).codes[record] as number;
            const byCode = childByCode[node] as Map<number, number>;
            let child = byCode.get(c);
            if (child === undefined) {
                child = parent.length;
                parent.push(node);
                code.push(c);
                depth.push(level + 1);
                children.push([]);
                childByCode.push(new Map());
                byCode.set(c, child);
                (children[node] as number[]).push(child);
            }
            node = child;
        }
        leafOf[j] = node;
    }
    return Object.freeze({
        fields,
        parent,
        code,
        depth,
        children,
        childByCode,
        leafOf,
    });
}

/** The node of a key path, or -1 when the axis has no such group. */
export function findNode(trie: Trie, key: KeyPath): number {
    if (key.length > trie.fields.length) return -1;
    let node = 0;
    for (const [level, value] of key.entries()) {
        const c = (trie.fields[level] as FieldColumn).codeOf.get(value);
        const child =
            c === undefined ? undefined : trie.childByCode[node]?.get(c);
        if (child === undefined) return -1;
        node = child;
    }
    return node;
}

const keys = new WeakMap<Trie, KeyPath[]>();

/** A node's key path, frozen and the same array while the trie is. */
export function keyPathOf(trie: Trie, node: number): KeyPath {
    const cache = weakSlot(keys, trie, (): KeyPath[] => []);
    let key = cache[node];
    if (!key) {
        const up = trie.parent[node] as number;
        key =
            up < 0
                ? Object.freeze([])
                : Object.freeze([
                      ...keyPathOf(trie, up),
                      (
                          trie.fields[
                              (trie.depth[node] as number) - 1
                          ] as FieldColumn
                      ).values[trie.code[node] as number] as Scalar,
                  ]);
        cache[node] = key;
    }
    return key;
}

/** Whether `node` is `ancestor` or under it. */
export function isUnder(trie: Trie, node: number, ancestor: number): boolean {
    const depth = trie.depth[ancestor] as number;
    let at = node;
    while ((trie.depth[at] as number) > depth) at = trie.parent[at] as number;
    return at === ancestor;
}
