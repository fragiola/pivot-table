import {
    type HeaderCellState,
    type HeaderGridCell,
    useHeaderCell,
} from "../composables/use-header-cell";
import {
    definePrimitive,
    type PivotTableComponent,
    type PrimitiveProps,
    type SlotFunction,
} from "../utils/primitive";
import { type RenderSlot, renderElement } from "../utils/render";

/** The props of `PivotTable.HeaderCell`. */
export interface HeaderCellProps extends PrimitiveProps {
    /** the header cell part `PivotTable.Row`'s slot gives */
    cell: HeaderGridCell;
}

/** The slots of `PivotTable.HeaderCell`. */
export interface HeaderCellSlots extends RenderSlot<HeaderCellState> {
    /**
     * its content (`v-slot="state"`: the key's label, a collapse toggle wired by `useGroupToggle`:
     * yours); a component of yours in it renders again only when its props change
     */
    default?: SlotFunction<HeaderCellState>;
}

/**
 * A header cell (a `th`): a `columnheader` or a `rowheader` with its spans, a stop of the roving
 * focus. On a group, Enter and Space toggle it; in the compact tree column Right expands or goes
 * in and Left collapses or goes out (D6).
 */
export const HeaderCell: PivotTableComponent<HeaderCellProps, HeaderCellSlots> =
    definePrimitive<HeaderCellProps, HeaderCellSlots>(
        "HeaderCell",
        ["cell", "as"],
        (props, { attrs, slots }) => {
            const { state, props: own } = useHeaderCell(() => props.cell);
            return () => {
                const { style, ...attributes } = own.value;
                return renderElement({
                    tag: "th",
                    as: props.as,
                    attrs,
                    render: slots.render,
                    state: state.value,
                    props: attributes,
                    style,
                    children: () => slots.default?.(state.value),
                });
            };
        },
    );
