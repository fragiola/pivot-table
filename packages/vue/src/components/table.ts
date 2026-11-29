import type { RowLayout } from "@fragiola/pivot-table";
import { useView } from "../composables/internal";
import { domProps } from "../utils/dom-props";
import {
    definePrimitive,
    type PivotTableComponent,
    type PrimitiveProps,
    type SlotFunction,
} from "../utils/primitive";
import { type RenderSlot, renderElement } from "../utils/render";

/** What the table shows. */
export interface TableState {
    /** `compact` (a treegrid, one tree column) or `tabular` (a grid, a column per row field) */
    readonly rowLayout: RowLayout;
}

/** The props of `PivotTable.Table`. */
export type TableProps = PrimitiveProps;

/** The slots of `PivotTable.Table`. */
export interface TableSlots extends RenderSlot<TableState> {
    /** its head and body (`PivotTable.Head`, `PivotTable.Body`); its accessible name is yours */
    default?: SlotFunction<TableState>;
}

/**
 * The table (a `table`): a `treegrid` in the compact row layout, a `grid` in the tabular one, with
 * one tab stop and a roving focus over every header and cell (D6).
 */
export const Table: PivotTableComponent<TableProps, TableSlots> =
    definePrimitive<TableProps, TableSlots>(
        "Table",
        ["as"],
        (props, { attrs, slots }) => {
            const view = useView("PivotTable.Table", ({ engine, model }) => ({
                attributes: domProps(
                    engine.get("part-attributes-by", { part: "table" }),
                ),
                state: { rowLayout: model.get("grid").rowLayout },
            }));
            return () => {
                const { attributes, state } = view.value;
                return renderElement({
                    tag: "table",
                    as: props.as,
                    attrs,
                    render: slots.render,
                    state,
                    props: attributes,
                    children: () => slots.default?.(state),
                });
            };
        },
    );
