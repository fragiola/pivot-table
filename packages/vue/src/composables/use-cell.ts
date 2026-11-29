import type {
    AggregatorKind,
    CellValue,
    GridCell,
    KeyPath,
} from "@fragiola/pivot-table";
import {
    type ComputedRef,
    computed,
    type MaybeRefOrGetter,
    toValue,
} from "vue";
import { domProps, has, type PartProps } from "../utils/dom-props";
import { useView } from "./internal";

/** A value cell of a row, as `PivotTable.Row`'s slot gives it. */
export type ValueGridCell = Extract<GridCell, { part: "cell" }>;

/** What a value cell shows. */
export interface CellState {
    /** its aggregator's value (a number, a list, a text...; `null` with no record or no value) */
    readonly value: CellValue;
    /** its aggregator's kind; undefined where the lines show no cell (a group without subtotals) */
    readonly kind: AggregatorKind | undefined;
    /** how many records it holds */
    readonly count: number;
    /** the value it shows */
    readonly valueId: string | null;
    /** its row's key and its column's key (drill down with `cell-records-by`) */
    readonly rowKey: KeyPath;
    readonly colKey: KeyPath;
    /** a group's subtotal on either axis */
    readonly subtotal: boolean;
    /** a grand total on either axis */
    readonly total: boolean;
    /** it is the table's tab stop (`tabindex="0"`) */
    readonly tabStop: boolean;
    /** it has the focus */
    readonly focused: boolean;
}

/** What `useCell` gives: the cell's state, and the props of its element. */
export interface UseCellResult {
    readonly state: ComputedRef<CellState>;
    /** its role, part and position attributes and tab stop: `v-bind` them */
    readonly props: ComputedRef<PartProps>;
}

/**
 * A value cell (the composable of `PivotTable.Cell`) on your own element; `cell` is a value, a ref
 * or a getter. It subscribes to its own value and attributes only: what reads it renders again
 * when they change, never for another cell's change. Its state keeps its identity while it holds
 * the same data (a cell a collapse only moved).
 */
export function useCell(cell: MaybeRefOrGetter<ValueGridCell>): UseCellResult {
    const view = useView("useCell", ({ engine, model }) => {
        const { row, col } = toValue(cell);
        const attributes = engine.get("cell-attributes-by", { row, col });
        const value = model.get("cell-value-by", { row, col });
        const state: CellState = {
            value: value?.value ?? null,
            kind: value?.kind,
            count: value?.count ?? 0,
            valueId:
                (attributes["data-value-id"] as string | undefined) ?? null,
            rowKey: model.get("visible-rows")[row]?.key ?? [],
            colKey: model.get("visible-cols")[col]?.key ?? [],
            subtotal: has(attributes, "subtotal"),
            total: has(attributes, "total"),
            tabStop: attributes.tabindex === 0,
            focused: has(attributes, "focused"),
        };
        return { attributes: domProps(attributes), state };
    });
    return {
        state: computed(() => view.value.state),
        props: computed(() => view.value.attributes),
    };
}
