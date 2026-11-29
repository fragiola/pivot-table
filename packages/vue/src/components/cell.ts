import {
    type CellState,
    useCell,
    type ValueGridCell,
} from "../composables/use-cell";
import {
    definePrimitive,
    type PivotTableComponent,
    type PrimitiveProps,
    type SlotFunction,
} from "../utils/primitive";
import { type RenderSlot, renderElement } from "../utils/render";

/** The props of `PivotTable.Cell`. */
export interface CellProps extends PrimitiveProps {
    /** the value cell part `PivotTable.Row`'s slot gives */
    cell: ValueGridCell;
}

/** The slots of `PivotTable.Cell`. */
export interface CellSlots extends RenderSlot<CellState> {
    /**
     * its content (`v-slot="state"`: the value formatted, yours, `Intl.NumberFormat`); a
     * component of yours in it renders again only when its props change (not when a collapse only
     * moved the cell)
     */
    default?: SlotFunction<CellState>;
}

/**
 * A value cell (a `td`, `role="gridcell"`): a stop of the roving focus. It renders again only when
 * its own value or attributes change.
 */
export const Cell: PivotTableComponent<CellProps, CellSlots> = definePrimitive<
    CellProps,
    CellSlots
>("Cell", ["cell", "as"], (props, { attrs, slots }) => {
    const { state, props: own } = useCell(() => props.cell);
    return () =>
        renderElement({
            tag: "td",
            as: props.as,
            attrs,
            render: slots.render,
            state: state.value,
            props: own.value,
            children: () => slots.default?.(state.value),
        });
});
