// The model's `get` and `is` keys (D8): every read is a key (`../guidelines/architecture/model-api.md`).
// Each reads the live state through the computation, so a middleware's `ctx.get` inside a batch
// sees what the batch did so far. A read keeps its result's identity while what it reads is the
// same, so an adapter re-renders only what changed.
import type { AggregatorKind } from "../aggregators/define-aggregator";
import {
    type AreaName,
    type AttributesGetMap,
    attributeGetters,
} from "../attributes/part-attributes";
import { buildGrid } from "../attributes/table-grid";
import type { CommandDefinition } from "../commands/define";
import type { ValueCells } from "../compute/aggregate-value";
import { findNode, isUnder, type Trie } from "../compute/build-trie";
import type { Computation } from "../compute/computation";
import type {
    AxisView,
    Cell,
    HeaderCell,
    VisibleLine,
} from "../compute/compute-types";
import { maskOf } from "../compute/filter-records";
import { memo, weakSlot } from "../compute/memo";
import type { Rules } from "../document/document-rules";
import { filterOf } from "../document/filter-of";
import { keyOf } from "../document/key-path";
import type {
    Axis,
    DefaultTypes,
    FieldName,
    KeyPath,
    PivotTableDocument,
    PivotTableTypes,
    Value,
} from "../document/pivot-table-types";
import type { Scalar } from "../document/scalar";
import type {
    FieldArea,
    FieldInfo,
    FieldPlace,
    FieldValue,
} from "../fields/field-types";
import { fieldColumn, type RecordIndex, rankOf } from "../fields/index-records";
import type { JsonSchema } from "../schema/json-schema";
import { freeze, type PivotTableState } from "./store";

/** A command as `get("commands")` lists it: its name, description and JSON Schemas. */
export interface CommandSchemas {
    readonly name: string;
    readonly description: string;
    readonly payloadSchema: JsonSchema;
    readonly resultSchema: JsonSchema;
}

/** An aggregator as `get("aggregators")` lists it (an aggregator picker's options). */
export interface AggregatorInfo {
    readonly id: string;
    readonly inputs: 0 | 1 | 2;
    readonly kind: AggregatorKind;
}

/** A cell's place: its row's key, its column's key and its value. */
export interface CellPosition {
    readonly rowKey: KeyPath;
    readonly colKey: KeyPath;
}

/** The smallest and largest number of a value's cells (a heatmap's scale, data only). */
export interface ValueScale {
    readonly min: number | null;
    readonly max: number | null;
}

/** The computed table as JSON (`/export`, charts): its lines, headers and every cell. */
export interface PivotTableData<T extends PivotTableTypes = DefaultTypes> {
    readonly rowFields: readonly FieldName<T>[];
    readonly colFields: readonly FieldName<T>[];
    readonly values: readonly (Value<T> & { readonly kind: AggregatorKind })[];
    readonly valuesAxis: Axis;
    readonly rows: readonly VisibleLine[];
    readonly cols: readonly VisibleLine[];
    readonly rowHeaders: readonly HeaderCell[];
    readonly colHeaders: readonly HeaderCell[];
    /** row by row, column by column: the cell, `null` where a line shows no cells */
    readonly cells: readonly (readonly (Cell | null)[])[];
}

/** The `get` keys: each one's payload and result (the part attributes' among them, D7). */
export interface GetMap<T extends PivotTableTypes = DefaultTypes>
    extends AttributesGetMap {
    /** the document, for storage or a server */
    "pivot-table-json": {
        payload: undefined;
        result: PivotTableDocument<T>;
    };
    /** the records the table is computed over, as objects */
    records: { payload: undefined; result: readonly T["record"][] };
    commands: { payload: undefined; result: readonly CommandSchemas[] };
    aggregators: { payload: undefined; result: readonly AggregatorInfo[] };
    /** every field the app configured or the records hold, but the hidden ones */
    fields: { payload: undefined; result: readonly FieldInfo<T>[] };
    /** a field's distinct values in its order, with their counts and the filter's say */
    "field-values-by": {
        payload: { field: FieldName<T>; search?: string };
        result: readonly FieldValue[];
    };
    "row-headers": { payload: undefined; result: readonly HeaderCell[] };
    "col-headers": { payload: undefined; result: readonly HeaderCell[] };
    "visible-rows": { payload: undefined; result: readonly VisibleLine[] };
    "visible-cols": { payload: undefined; result: readonly VisibleLine[] };
    "cell-by": {
        payload: CellPosition & { valueId: string };
        result: Cell | undefined;
    };
    /**
     * the cell a row line and a column line show (their indexes in `visible-rows` and
     * `visible-cols`, as `row-cells-by` gives them), `null` where a line shows no cells: what an
     * adapter's cell renders
     */
    "cell-value-by": {
        payload: { row: number; col: number };
        result: Cell | null;
    };
    /** the items an area of the field list shows, in order: its fields, or the values' ids */
    "area-items-by": {
        payload: { area: AreaName };
        result: readonly string[];
    };
    /** drill-down: the records of a cell */
    "cell-records-by": {
        payload: CellPosition;
        result: readonly T["record"][];
    };
    /** drill-down: the field values that select a cell's records (its axes' keys) */
    "cell-filter-by": {
        payload: CellPosition;
        result: Readonly<Record<string, Scalar>> | undefined;
    };
    /** the scale of a value's leaf cells: every one, one row's or one column's */
    "value-scale-by": {
        payload: {
            valueId: string;
            scope: "all" | "row" | "col";
            key?: KeyPath;
        };
        result: ValueScale;
    };
    table: { payload: undefined; result: PivotTableData<T> };
}

/** The `is` keys: each one's payload. */
export interface IsMap {
    /** the group is collapsed (whether the grouping has it now or not) */
    "group-collapsed": { axis: Axis; key: KeyPath };
    /** the field's filter leaves the value out */
    "value-filtered": { field: string; value: Scalar };
    /** a filter applies to the field */
    "field-filtered": { field: string };
}

/** What the reads are built from. */
export interface ReadContext {
    readonly state: () => PivotTableState;
    readonly rules: Rules;
    readonly computation: Computation;
    readonly catalogue: readonly CommandDefinition[];
}

/** The node of a key on an axis, -1 when the grouping has none. */
const nodeOf = (computation: Computation, axis: Axis, key: KeyPath) =>
    findNode(computation.trie(axis), key);

/** Whether a line is a leaf cell's: a leaf, or the only line of an axis with no field. */
/** A trie's leaf: a node of its last level (the root when the axis has no field). */
const isLeaf = (trie: Trie, node: number) =>
    trie.depth[node] === trie.fields.length;

/** A trie's leaves. */
const leavesOf = (trie: Trie) => {
    const leaves: number[] = [];
    for (let node = 0; node < trie.depth.length; node++) {
        if (isLeaf(trie, node)) leaves.push(node);
    }
    return leaves;
};

/** The `get` keys' readers. */
export function getters(context: ReadContext): {
    readonly [K in keyof GetMap]: (
        payload: GetMap[K]["payload"],
    ) => GetMap[K]["result"];
} {
    const { state, rules, computation } = context;
    const doc = () => state().document;
    const commands = freeze(
        context.catalogue.map(
            ({ name, description, payloadSchema, resultSchema }) =>
                freeze({ name, description, payloadSchema, resultSchema }),
        ),
    );
    const aggregators = freeze(
        [...rules.aggregators.values()].map(({ id, inputs, kind }) =>
            freeze({ id, inputs, kind }),
        ),
    );
    const fields = memo(
        (
            index: RecordIndex,
            rows: readonly string[],
            cols: readonly string[],
            filters: PivotTableDocument["filters"],
        ): readonly FieldInfo[] =>
            freeze(
                [...index.fields.values()]
                    .filter((column) => !rules.fields.get(column.name)?.hidden)
                    .map((column) => {
                        const place: FieldPlace = rows.includes(column.name)
                            ? "rows"
                            : cols.includes(column.name)
                              ? "cols"
                              : "unused";
                        return freeze({
                            name: column.name,
                            datatype: column.datatype,
                            place,
                            areas: freeze(
                                rules.fields.get(column.name)?.areas ??
                                    (["rows", "cols", "values"] as FieldArea[]),
                            ),
                            derived: column.derived,
                            filtered:
                                filterOf(filters, column.name) !== undefined,
                        });
                    }),
            ),
    );
    // a field's values by search, kept while the index and the field's filter are the same
    const valueLists = new WeakMap<
        RecordIndex,
        Map<string, { filter: unknown; list: readonly FieldValue[] }>
    >();
    const view = (axis: Axis): AxisView => computation.view(axis);
    const cellOf = (
        cells: ValueCells,
        rowKey: KeyPath,
        colKey: KeyPath,
    ): Cell => {
        const row = nodeOf(computation, "rows", rowKey);
        const col = nodeOf(computation, "cols", colKey);
        return row < 0 || col < 0 ? cells.empty : cells.cellAt(row, col);
    };
    /** The cell a row line and a column line show: `null` where either shows none. */
    const lineCell = (
        row: VisibleLine,
        col: VisibleLine,
        cellsOf: (valueId: string) => ValueCells | undefined,
    ): Cell | null => {
        const valueId = row.valueId ?? col.valueId;
        const cells = valueId === null ? undefined : cellsOf(valueId);
        return cells && row.cells && col.cells
            ? cellOf(cells, row.key, col.key)
            : null;
    };
    const table = memo(
        (
            rowView: AxisView,
            colView: AxisView,
            doc: PivotTableDocument,
        ): PivotTableData => {
            const valueCells = new Map(
                doc.values.map((value) => [
                    value.id,
                    computation.cells(value.id) as ValueCells,
                ]),
            );
            return freeze({
                rowFields: doc.rows,
                colFields: doc.cols,
                values: freeze(
                    doc.values.map((value) =>
                        freeze({
                            ...value,
                            kind: (rules.aggregators.get(value.aggregator)
                                ?.kind ?? "number") as AggregatorKind,
                        }),
                    ),
                ),
                valuesAxis: doc.valuesAxis,
                rows: rowView.lines,
                cols: colView.lines,
                rowHeaders: rowView.headers,
                colHeaders: colView.headers,
                cells: freeze(
                    rowView.lines.map((row) =>
                        freeze(
                            colView.lines.map((col) =>
                                lineCell(row, col, (id) => valueCells.get(id)),
                            ),
                        ),
                    ),
                ),
            });
        },
    );
    // the scales asked, kept while the groupings and the values are the same
    const scales = memo(
        (_rows: Trie, _cols: Trie, _values: readonly Value[]) =>
            new Map<string, ValueScale>(),
    );
    const grid = memo(buildGrid);
    const valueIds = memo((values: readonly Value[]) =>
        freeze(values.map((value) => value.id)),
    );
    const fieldList = () =>
        fields(computation.index(), doc().rows, doc().cols, doc().filters);
    const unusedFields = memo((list: readonly FieldInfo[]) =>
        freeze(list.filter((f) => f.place === "unused").map((f) => f.name)),
    );
    const collapsed = questions(context)["group-collapsed"];
    return {
        ...attributeGetters({
            grid: () => grid(view("rows"), view("cols"), doc().rowLayout),
            fields: fieldList,
            valueIds: () => valueIds(doc().values),
            collapsed: (axis, key) => collapsed({ axis, key }),
        }),
        "pivot-table-json": () => doc(),
        records: () => state().records,
        commands: () => commands,
        aggregators: () => aggregators,
        fields: fieldList,
        "field-values-by": ({ field, search }) => {
            const index = computation.index();
            const filter = filterOf(doc().filters, field);
            const lists = weakSlot(valueLists, index, () => new Map());
            const id = `${field}\u0000${search ?? ""}`;
            const cached = lists.get(id);
            if (cached && cached.filter === filter) return cached.list;
            const column = fieldColumn(index, field);
            const mask = filter && maskOf(index, field, filter);
            const rank = rankOf(column, rules.fields.get(field));
            const needle = search?.toLowerCase();
            const list = freeze(
                column.values
                    .map((value, code) => ({ value, code }))
                    .filter(
                        ({ value }) =>
                            !needle ||
                            (value !== null &&
                                String(value).toLowerCase().includes(needle)),
                    )
                    .sort(
                        (a, b) =>
                            (rank[a.code] as number) - (rank[b.code] as number),
                    )
                    .map(({ value, code }) =>
                        freeze({
                            value,
                            count: column.counts[code] as number,
                            included: !mask || mask[code] === 1,
                        }),
                    ),
            );
            lists.set(id, { filter, list });
            return list;
        },
        "row-headers": () => view("rows").headers,
        "col-headers": () => view("cols").headers,
        "visible-rows": () => view("rows").lines,
        "visible-cols": () => view("cols").lines,
        "cell-by": ({ rowKey, colKey, valueId }) => {
            const cells = computation.cells(valueId);
            return cells && cellOf(cells, rowKey, colKey);
        },
        "cell-value-by": ({ row, col }) => {
            const rowLine = view("rows").lines[row];
            const colLine = view("cols").lines[col];
            return rowLine && colLine
                ? lineCell(rowLine, colLine, computation.cells)
                : null;
        },
        "area-items-by": ({ area }) => {
            if (area === "rows" || area === "cols") return doc()[area];
            if (area === "values") return valueIds(doc().values);
            return unusedFields(fieldList());
        },
        "cell-records-by": ({ rowKey, colKey }) => {
            const rows = computation.trie("rows");
            const cols = computation.trie("cols");
            const row = findNode(rows, rowKey);
            const col = findNode(cols, colKey);
            if (row < 0 || col < 0) return freeze([]);
            const kept = computation.kept();
            const { records } = computation.index();
            const found: (typeof records)[number][] = [];
            for (let j = 0; j < kept.length; j++) {
                if (
                    isUnder(rows, rows.leafOf[j] as number, row) &&
                    isUnder(cols, cols.leafOf[j] as number, col)
                ) {
                    found.push(
                        records[kept[j] as number] as (typeof records)[number],
                    );
                }
            }
            return freeze(found);
        },
        "cell-filter-by": ({ rowKey, colKey }) => {
            const current = doc();
            if (
                rowKey.length > current.rows.length ||
                colKey.length > current.cols.length
            ) {
                return undefined;
            }
            const criteria: Record<string, Scalar> = {};
            for (const [i, value] of rowKey.entries()) {
                criteria[current.rows[i] as string] = value;
            }
            for (const [i, value] of colKey.entries()) {
                criteria[current.cols[i] as string] = value;
            }
            return freeze(criteria);
        },
        "value-scale-by": ({ valueId, scope, key }) => {
            const rows = computation.trie("rows");
            const cols = computation.trie("cols");
            const byPayload = scales(rows, cols, doc().values);
            const id = `${valueId}\u0000${scope}\u0000${key ? keyOf(key) : ""}`;
            const cached = byPayload.get(id);
            if (cached) return cached;
            const cells = computation.cells(valueId);
            let min: number | null = null;
            let max: number | null = null;
            if (cells) {
                // every leaf, collapsed or not (a collapse keeps the colours)
                const only = (trie: Trie, on: boolean) => {
                    if (!on) return leavesOf(trie);
                    const node = key ? findNode(trie, key) : -1;
                    return node >= 0 && isLeaf(trie, node) ? [node] : [];
                };
                const colLeaves = only(cols, scope === "col");
                for (const row of only(rows, scope === "row")) {
                    for (const col of colLeaves) {
                        const { value } = cells.cellAt(row, col);
                        if (typeof value === "number") {
                            min = min === null || value < min ? value : min;
                            max = max === null || value > max ? value : max;
                        }
                    }
                }
            }
            const scale = freeze({ min, max });
            byPayload.set(id, scale);
            return scale;
        },
        table: () => table(view("rows"), view("cols"), doc()),
    };
}

// the collapsed groups of an axis as a set of key strings, made once per `collapsed` slice
const collapsedIds = new WeakMap<readonly KeyPath[], ReadonlySet<string>>();

/** The `is` keys' readers. */
export function questions(context: ReadContext): {
    readonly [K in keyof IsMap]: (payload: IsMap[K]) => boolean;
} {
    const { state } = context;
    return {
        "group-collapsed": ({ axis, key }) => {
            const keys = state().document.collapsed[axis];
            return weakSlot(
                collapsedIds,
                keys,
                () => new Set(keys.map(keyOf)),
            ).has(keyOf(key));
        },
        "value-filtered": ({ field, value }) => {
            const filter = filterOf(state().document.filters, field);
            if (!filter) return false;
            return "include" in filter
                ? !filter.include.includes(value)
                : filter.exclude.includes(value);
        },
        "field-filtered": ({ field }) =>
            filterOf(state().document.filters, field) !== undefined,
    };
}
