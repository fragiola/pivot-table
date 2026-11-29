import type { GridCell } from "@fragiola/pivot-table";
import { h, type VNode } from "vue";
import { useView } from "../composables/internal";
import { domProps, has, type PartProps } from "../utils/dom-props";
import { shareBy } from "../utils/equal";
import { MemoCall, memoSlot, type SlotCall } from "../utils/memo-call";
import {
    definePrimitive,
    type PivotTableComponent,
    type PrimitiveProps,
    type SlotFunction,
} from "../utils/primitive";
import { type RenderSlot, renderElement } from "../utils/render";
import { rangeOf, windowOf } from "../utils/virtual-window";
import { Spacer } from "./spacer";

/** What a row shows. */
export interface RowState {
    readonly rowIndex: number;
    /** a row of the head (a column header level), not of a row line */
    readonly head: boolean;
    /** the row line's depth (0 for the grand total; none in the head) */
    readonly level: number | undefined;
    /** a group's own line (its subtotal) or a subtotal line */
    readonly subtotal: boolean;
    readonly total: boolean;
    readonly collapsed: boolean;
    readonly expanded: boolean;
}

/** The props of `PivotTable.Row`. */
export interface RowProps extends PrimitiveProps {
    /** its grid row index (`PivotTable.Cols` and `PivotTable.Rows` give it) */
    rowIndex: number;
}

/** The slots of `PivotTable.Row`. */
export interface RowSlots extends RenderSlot<RowState> {
    /**
     * renders a part of the row (`v-slot="{ cell }"`), in order (`row-cells-by`): render
     * `PivotTable.Corner` for the corner, `PivotTable.HeaderCell` for a header cell and
     * `PivotTable.Cell` for a value cell. Called again only for the parts that change
     */
    default?: SlotFunction<{ cell: GridCell }>;
}

/** What a row shows: its attributes, its parts, and whether a window leaves columns out. */
interface RowView {
    readonly attributes: PartProps;
    readonly cells: readonly GridCell[];
    readonly virtual: boolean;
}

/** A part's identity in the row. */
const keyOf = (cell: GridCell) =>
    cell.part === "corner"
        ? "corner"
        : cell.part === "cell"
          ? `c:${cell.col}`
          : `h:${cell.header.level}:${cell.header.kind}:${cell.header.path}:${cell.header.valueId ?? ""}`;

/**
 * A row of the grid (a `tr`): a head row or a row line's (`aria-level` and `aria-expanded` on a
 * compact group). It renders its slot per part, and with `virtualization()` puts the spacers
 * standing for the columns left out around the window's cells.
 */
export const Row: PivotTableComponent<RowProps, RowSlots> = definePrimitive<
    RowProps,
    RowSlots
>("Row", ["rowIndex", "as"], (props, { attrs, slots }) => {
    const call = memoSlot<{ cell: GridCell }>(slots);
    const view = useView<RowView>(
        "PivotTable.Row",
        ({ engine, model }, last) => {
            const { rowIndex } = props;
            const window = windowOf(engine);
            const cells = model.get("row-cells-by", {
                rowIndex,
                range: rangeOf(window),
            });
            return {
                attributes: domProps(
                    engine.get("row-attributes-by", { rowIndex }),
                ),
                // a part kept by a scroll keeps its object: its slot call is skipped
                cells: shareBy(last?.cells, cells, keyOf),
                virtual: !!window,
            };
        },
    );
    return () => {
        const { attributes, cells, virtual } = view.value;
        const level = attributes["data-level"];
        const state: RowState = {
            rowIndex: props.rowIndex,
            head: level === undefined,
            level: level === undefined ? undefined : Number(level),
            subtotal: has(attributes, "subtotal"),
            total: has(attributes, "total"),
            collapsed: has(attributes, "collapsed"),
            expanded: has(attributes, "expanded"),
        };
        const each = call() as SlotCall<Record<string, unknown>> | undefined;
        return renderElement({
            tag: "tr",
            as: props.as,
            attrs,
            render: slots.render,
            state,
            props: attributes,
            children: () => {
                const parts: VNode[] = cells.map((cell) =>
                    h(MemoCall, {
                        key: keyOf(cell),
                        call: each,
                        name: "cell",
                        arg: cell,
                    }),
                );
                if (virtual) {
                    // the columns' spacer goes before the first column header or cell, after
                    // the row headers
                    const first = cells.findIndex(
                        (cell) =>
                            cell.part === "cell" ||
                            (cell.part === "header-cell" &&
                                cell.axis === "cols"),
                    );
                    parts.splice(
                        first < 0 ? parts.length : first,
                        0,
                        h(Spacer, {
                            key: "spacer:before",
                            axis: "cols",
                            side: "before",
                        }),
                    );
                    parts.push(
                        h(Spacer, {
                            key: "spacer:after",
                            axis: "cols",
                            side: "after",
                        }),
                    );
                }
                return parts;
            },
        });
    };
});
