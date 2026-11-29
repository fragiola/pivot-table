// Stage 5 of the computation, the flattening (D4): an axis' visible lines and header cells from its
// ordered trie and its collapsed groups, with no aggregation. Nested headers (the columns, and the
// rows in the tabular layout) list a group's children, then its subtotal, a collapsed group as one
// line; the compact rows list each group as a line of its own (its header and its subtotal cells)
// before its children. One line per value when the values are along the axis. A line keeps its
// identity while its trie, its place and its state are the same.
import type { KeyPath } from "../document/pivot-table-types";
import { findNode, keyPathOf, type Trie } from "./build-trie";
import type {
    AxisView,
    HeaderCell,
    LineKind,
    VisibleLine,
} from "./compute-types";
import { weakSlot } from "./memo";
import type { Ordered } from "./order-axis";
import { WORK } from "./work";

/** What an axis' flattening reads besides its trie. */
export interface FlattenOptions {
    readonly collapsed: readonly KeyPath[];
    /** the grand total line (always there when the axis has no field) */
    readonly total: boolean;
    readonly subtotals: boolean;
    /** nested headers (columns, tabular rows) or one tree column (compact rows) */
    readonly nested: boolean;
    /** the values' ids when they are along this axis, else `null` */
    readonly valueIds: readonly string[] | null;
}

const lineCaches = new WeakMap<Trie, Map<string, VisibleLine>>();

/** Flattens an axis. */
export function flattenAxis(
    trie: Trie,
    ordered: Ordered,
    options: FlattenOptions,
): AxisView {
    WORK.flatten++;
    const { subtotals, nested, valueIds } = options;
    const depthOf = trie.fields.length;
    const collapsed = new Set<number>();
    for (const key of options.collapsed) {
        if (key.length > 0 && key.length < depthOf) {
            const node = findNode(trie, key);
            if (node > 0) collapsed.add(node);
        }
    }
    const cache = weakSlot(
        lineCaches,
        trie,
        () => new Map<string, VisibleLine>(),
    );
    const lines: VisibleLine[] = [];
    const headers: HeaderCell[] = [];
    const each = valueIds?.length ? valueIds : [null];
    const valueLevel = (valueIds?.length ?? 0) >= 2;
    // the header levels the fields take: one per field when nested, the tree column when compact
    const fieldLevels = nested ? depthOf : Math.min(depthOf, 1);
    // a total always has a header level, but where a value level stands for it
    const totalLevels = Math.max(fieldLevels, valueLevel ? 0 : 1);

    const header = (
        node: number,
        kind: HeaderCell["kind"],
        state: { collapsed: boolean; path: string; valueId?: string | null },
        start: number,
        span: number,
        level: number,
        levels: number,
    ) => {
        headers.push(
            Object.freeze({
                key: keyPathOf(trie, node),
                kind,
                collapsed: state.collapsed,
                path: state.path,
                valueId: state.valueId ?? null,
                start,
                span,
                level,
                levels,
            }),
        );
    };

    /** Adds a node's lines (one per value), and the values' headers; returns the first line. */
    const emit = (
        node: number,
        kind: LineKind,
        isCollapsed: boolean,
        cells: boolean,
        path: string,
    ) => {
        const start = lines.length;
        for (const valueId of each) {
            const id = `${node}:${kind}:${valueId}`;
            let line = cache.get(id);
            if (
                line?.collapsed !== isCollapsed ||
                line.cells !== cells ||
                line.path !== path
            ) {
                line = Object.freeze({
                    key: keyPathOf(trie, node),
                    depth: trie.depth[node] as number,
                    kind,
                    collapsed: isCollapsed,
                    cells,
                    path,
                    valueId,
                });
                cache.set(id, line);
            }
            if (valueLevel) {
                header(
                    node,
                    "value",
                    { collapsed: false, path, valueId },
                    lines.length,
                    1,
                    fieldLevels,
                    1,
                );
            }
            lines.push(line);
        }
        return start;
    };

    const visit = (node: number, path: string) => {
        const depth = trie.depth[node] as number;
        const leaf = depth === depthOf;
        const isCollapsed = !leaf && collapsed.has(node);
        const kind = leaf ? "leaf" : "group";
        const state = { collapsed: isCollapsed, path };
        const children = ordered[node] as readonly number[];
        if (!nested) {
            const start = emit(
                node,
                kind,
                isCollapsed,
                leaf || isCollapsed || subtotals,
                path,
            );
            header(node, kind, state, start, lines.length - start, 0, 1);
            if (!leaf && !isCollapsed) {
                for (const [i, child] of children.entries()) {
                    visit(child, `${path}/${i}`);
                }
            }
            return;
        }
        if (leaf || isCollapsed) {
            const start = emit(node, kind, isCollapsed, true, path);
            header(
                node,
                kind,
                state,
                start,
                lines.length - start,
                depth - 1,
                fieldLevels - depth + 1,
            );
            return;
        }
        const start = lines.length;
        for (const [i, child] of children.entries())
            visit(child, `${path}/${i}`);
        if (subtotals) {
            const at = emit(node, "subtotal", false, true, path);
            header(
                node,
                "subtotal",
                state,
                at,
                lines.length - at,
                depth,
                fieldLevels - depth,
            );
        }
        header(node, kind, state, start, lines.length - start, depth - 1, 1);
    };

    if (depthOf > 0) {
        (ordered[0] as readonly number[]).forEach((child, i) => {
            visit(child, `/${i}`);
        });
    }
    if (options.total || depthOf === 0) {
        const start = emit(0, "total", false, true, "");
        if (totalLevels > 0) {
            header(
                0,
                "total",
                { collapsed: false, path: "" },
                start,
                lines.length - start,
                0,
                totalLevels,
            );
        }
    }
    headers.sort((a, b) => a.level - b.level || a.start - b.start);
    return Object.freeze({
        lines: Object.freeze(lines),
        headers: Object.freeze(headers),
    });
}
