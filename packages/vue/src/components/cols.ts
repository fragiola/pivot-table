import { h } from "vue";
import { useView } from "../composables/internal";
import { MemoCall, memoSlot, type SlotCall } from "../utils/memo-call";
import {
    definePrimitive,
    type PivotTableComponent,
    type SlotFunction,
} from "../utils/primitive";

/** The props of `PivotTable.Cols`: none. */
export type ColsProps = Record<never, never>;

/** The slots of `PivotTable.Cols`. */
export interface ColsSlots {
    /**
     * renders a row of the head (`v-slot="{ rowIndex }"`), one per column header level, with its
     * grid row index: render a `PivotTable.Row`. Called again only for the rows that change
     */
    default?: SlotFunction<{ rowIndex: number }>;
}

/** The head's rows: the column headers' levels, each a row of the grid. It renders no element. */
export const Cols: PivotTableComponent<ColsProps, ColsSlots> = definePrimitive<
    ColsProps,
    ColsSlots
>("Cols", [], (_, { slots }) => {
    const call = memoSlot<{ rowIndex: number }>(slots);
    const count = useView(
        "PivotTable.Cols",
        ({ model }) => model.get("grid").headRowCount,
    );
    return () => {
        const each = call() as SlotCall<Record<string, unknown>> | undefined;
        return Array.from({ length: count.value }, (_, rowIndex) =>
            h(MemoCall, {
                key: rowIndex,
                call: each,
                name: "rowIndex",
                arg: rowIndex,
            }),
        );
    };
});
