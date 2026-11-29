// Stage 4 of the computation, the order (D4): every group's children sorted, once per grouping and
// order. By key, each level by its field's rank (natural, explicit or a comparator, ranked once
// per index); by value, by the value's cached totals of each child (its row's or its column's
// total), ties by key, a group with no value last. Descending by key keeps the missing bucket last.
import type { CellValue } from "../aggregators/define-aggregator";
import type { Axis, Order } from "../document/pivot-table-types";
import type { FieldConfig } from "../fields/field-types";
import { rankOf } from "../fields/index-records";
import { naturalCompare } from "../fields/natural-compare";
import type { ValueCells } from "./aggregate-value";
import type { Trie } from "./build-trie";
import { WORK } from "./work";

/** node → its children, ordered. */
export type Ordered = readonly (readonly number[])[];

/** Two values in order, `null` (and a list) last. */
function compareValues(a: CellValue, b: CellValue): number {
    const x = Array.isArray(a)
        ? null
        : (a as Exclude<CellValue, readonly unknown[]>);
    const y = Array.isArray(b)
        ? null
        : (b as Exclude<CellValue, readonly unknown[]>);
    return naturalCompare(x, y);
}

/** Orders every group's children of an axis. */
export function orderAxis(
    trie: Trie,
    axis: Axis,
    order: Order,
    configs: ReadonlyMap<string, FieldConfig>,
    cells: ValueCells | undefined,
): Ordered {
    WORK.order++;
    const ranks = trie.fields.map((column) =>
        rankOf(column, configs.get(column.name)),
    );
    const sign = order.direction === "desc" ? -1 : 1;
    const missing = (node: number) => {
        const column = trie.fields[(trie.depth[node] as number) - 1];
        return column?.values[trie.code[node] as number] === null;
    };
    const keyCompare = (a: number, b: number) => {
        const rank = ranks[(trie.depth[a] as number) - 1] as Int32Array;
        return (
            (rank[trie.code[a] as number] as number) -
            (rank[trie.code[b] as number] as number)
        );
    };
    const totalOf = (node: number) =>
        cells
            ? (axis === "rows" ? cells.cellAt(node, 0) : cells.cellAt(0, node))
                  .value
            : null;
    const compare = cells
        ? (a: number, b: number) => {
              const x = totalOf(a);
              const y = totalOf(b);
              // a group with no value stays last in either direction
              if ((x === null) !== (y === null)) return x === null ? 1 : -1;
              return sign * compareValues(x, y) || keyCompare(a, b);
          }
        : sign > 0
          ? keyCompare
          : (a: number, b: number) =>
                Number(missing(a)) - Number(missing(b)) || -keyCompare(a, b);
    return trie.children.map((children) =>
        children.length < 2 ? children : children.slice().sort(compare),
    );
}
