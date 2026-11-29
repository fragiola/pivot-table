// The staged computation (D4), wired to the model's live state: index → filter → group (one trie
// per axis) → aggregate (one per value) → order → flatten, each stage memoised on its inputs, so a
// command recomputes only the stages it changed: a collapse only flattens, an order only orders
// and flattens, an aggregator change only aggregates its value, a filter regroups, a record set
// indexes once. Every stage runs on read, never on commit.
import type { Rules } from "../document/document-rules";
import type { Axis } from "../document/pivot-table-types";
import type { FieldConfig } from "../fields/field-types";
import { indexRecords, type RecordIndex } from "../fields/index-records";
import type { RecordObject } from "../fields/normalize-records";
import type { PivotTableState } from "../state/store";
import { aggregateValue, type ValueCells } from "./aggregate-value";
import { buildTrie, type Trie } from "./build-trie";
import type { AxisView } from "./compute-types";
import { filterRecords } from "./filter-records";
import { flattenAxis } from "./flatten-axis";
import { memo, same } from "./memo";
import { orderAxis } from "./order-axis";

/** The stages' results for the state the model reads now. */
export interface Computation {
    index(): RecordIndex;
    /** the indexes of the records the filters keep */
    kept(): Int32Array;
    trie(axis: Axis): Trie;
    /** a value's cells, `undefined` for a value the document does not have */
    cells(valueId: string): ValueCells | undefined;
    view(axis: Axis): AxisView;
}

/** The computation of a model, reading its state through `state()`. */
export function createComputation(
    state: () => PivotTableState,
    rules: Rules,
    configs: readonly FieldConfig[],
): Computation {
    const index = memo((records: PivotTableState["records"]) =>
        indexRecords(records as readonly RecordObject[], configs),
    );
    const kept = memo(filterRecords);
    const tries = { rows: memo(buildTrie), cols: memo(buildTrie) };
    const aggregations = new Map<string, typeof aggregateValue>();
    let ids: readonly string[] | undefined;
    const valueIds = memo((values: PivotTableState["document"]["values"]) => {
        ids = same(
            ids,
            values.map((value) => value.id),
        );
        return ids;
    });
    const order = (axis: Axis) =>
        memo(
            (
                t: Trie,
                o: PivotTableState["document"]["order"]["rows"],
                c?: ValueCells,
            ) => orderAxis(t, axis, o, rules.fields, c),
        );
    const orders = { rows: order("rows"), cols: order("cols") };
    const views = { rows: memo(flattenAxisArgs), cols: memo(flattenAxisArgs) };

    const computation: Computation = {
        index: () => index(state().records),
        kept: () => kept(computation.index(), state().document.filters),
        trie: (axis) =>
            tries[axis](
                computation.index(),
                computation.kept(),
                state().document[axis],
            ),
        cells(valueId) {
            const { values } = state().document;
            const value = values.find((each) => each.id === valueId);
            const aggregator = value && rules.aggregators.get(value.aggregator);
            if (!value || !aggregator) return undefined;
            if (aggregations.size > values.length) {
                for (const id of aggregations.keys()) {
                    if (!values.some((each) => each.id === id)) {
                        aggregations.delete(id);
                    }
                }
            }
            let aggregate = aggregations.get(valueId);
            if (!aggregate) {
                aggregate = memo(aggregateValue);
                aggregations.set(valueId, aggregate);
            }
            return aggregate(
                computation.index(),
                computation.kept(),
                computation.trie("rows"),
                computation.trie("cols"),
                value,
                aggregator,
            );
        },
        view(axis) {
            const doc = state().document;
            const axisOrder = doc.order[axis];
            const t = computation.trie(axis);
            const ordered = orders[axis](
                t,
                axisOrder,
                axisOrder.by === "value"
                    ? computation.cells(axisOrder.valueId)
                    : undefined,
            );
            return views[axis](
                t,
                ordered,
                doc.collapsed[axis],
                doc.totals[axis],
                doc.totals.subtotals,
                axis === "cols" || doc.rowLayout === "tabular",
                doc.valuesAxis === axis ? valueIds(doc.values) : null,
            );
        },
    };
    return computation;
}

/** `flattenAxis` with its options as arguments, so each one is memoised by identity. */
function flattenAxisArgs(
    trie: Trie,
    ordered: Parameters<typeof flattenAxis>[1],
    collapsed: Parameters<typeof flattenAxis>[2]["collapsed"],
    total: boolean,
    subtotals: boolean,
    nested: boolean,
    valueIds: readonly string[] | null,
): AxisView {
    return flattenAxis(trie, ordered, {
        collapsed,
        total,
        subtotals,
        nested,
        valueIds,
    });
}
