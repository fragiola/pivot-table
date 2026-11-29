import type {
    AggregatorKind,
    DefaultTypes,
    PivotTableTypes,
    Value,
} from "@fragiola/pivot-table";
import {
    type ComputedRef,
    computed,
    type MaybeRefOrGetter,
    toValue,
} from "vue";
import { domProps, type PartProps } from "../utils/dom-props";
import { useView } from "./internal";

/** What a value of the values area shows. */
export interface ValueState<T extends PivotTableTypes = DefaultTypes> {
    readonly valueId: string;
    /** the value (its aggregator, its input fields, its options); undefined once removed */
    readonly value: Value<T> | undefined;
    /** its aggregator's kind (a count, a number, a ratio, ...) */
    readonly kind: AggregatorKind | undefined;
}

/** What `useValue` gives: the value's state, and the props of its element. */
export interface UseValueResult<T extends PivotTableTypes = DefaultTypes> {
    readonly state: ComputedRef<ValueState<T>>;
    /** its part attributes: `v-bind` them */
    readonly props: ComputedRef<PartProps>;
}

/**
 * A value of the values area (the composable of `PivotTable.Value`) on your own element;
 * `valueId` is a value, a ref or a getter.
 */
export function useValue<T extends PivotTableTypes = DefaultTypes>(
    valueId: MaybeRefOrGetter<string>,
): UseValueResult<T> {
    const view = useView("useValue", ({ engine, model }) => {
        const id = toValue(valueId);
        const value = model
            .get("pivot-table-json")
            .values.find((each) => each.id === id);
        const state: ValueState<T> = {
            valueId: id,
            value: value as Value<T> | undefined,
            kind: model
                .get("aggregators")
                .find((each) => each.id === value?.aggregator)?.kind,
        };
        return {
            props: domProps(engine.get("value-attributes-by", { valueId: id })),
            state,
        };
    });
    return {
        state: computed(() => view.value.state),
        props: computed(() => view.value.props),
    };
}
