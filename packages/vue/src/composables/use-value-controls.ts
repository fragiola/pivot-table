import type {
    AggregatorInfo,
    DefaultTypes,
    FieldInfo,
    FieldName,
    PivotTableTypes,
    Value,
} from "@fragiola/pivot-table";
import { type ComputedRef, type MaybeRefOrGetter, toValue } from "vue";
import { usePivotTableContext } from "../context";
import { useView } from "./internal";

/** What a value's controls show: its aggregator picker and its input fields' pickers. */
export interface ValueControlsState<T extends PivotTableTypes = DefaultTypes> {
    /** the value; undefined once removed */
    readonly value: Value<T> | undefined;
    /** its aggregator (its inputs: how many field pickers to show) */
    readonly aggregator: AggregatorInfo | undefined;
    /** every aggregator the model knows (the picker's options) */
    readonly aggregators: readonly AggregatorInfo[];
    /** the fields a value may read (the field pickers' options) */
    readonly fields: readonly FieldInfo<T>[];
}

/** What `useValueControls` gives: the controls' state and the value commands. */
export interface UseValueControlsResult<
    T extends PivotTableTypes = DefaultTypes,
> {
    readonly state: ComputedRef<ValueControlsState<T>>;
    /** `value.set-aggregator` (its first fields kept; refused when it reads more than it has) */
    readonly setAggregator: (aggregator: string) => void;
    /** `value.set-fields` */
    readonly setFields: (fields: readonly FieldName<T>[]) => void;
    /** `value.move` to an index of the values */
    readonly move: (index: number) => void;
    /** `value.remove` */
    readonly remove: () => void;
}

/**
 * A value's aggregator and input fields on your own selects and buttons; `valueId` is a value, a
 * ref or a getter.
 */
export function useValueControls<T extends PivotTableTypes = DefaultTypes>(
    valueId: MaybeRefOrGetter<string>,
): UseValueControlsResult<T> {
    const { model } = usePivotTableContext("useValueControls");
    const state = useView("useValueControls", ({ model }) => {
        const id = toValue(valueId);
        const value = model
            .get("pivot-table-json")
            .values.find((each) => each.id === id);
        const aggregators = model.get("aggregators");
        return {
            value,
            aggregator: aggregators.find(
                (each) => each.id === value?.aggregator,
            ),
            aggregators,
            fields: model
                .get("fields")
                .filter((field) => field.areas.includes("values")),
        };
    });
    return {
        state: state as unknown as ComputedRef<ValueControlsState<T>>,
        setAggregator: (aggregator) => {
            model.run("value.set-aggregator", {
                valueId: toValue(valueId),
                aggregator,
            });
        },
        setFields: (fields) => {
            model.run("value.set-fields", {
                valueId: toValue(valueId),
                fields: [...fields] as string[],
            });
        },
        move: (index) => {
            model.run("value.move", { valueId: toValue(valueId), index });
        },
        remove: () => {
            model.run("value.remove", { valueId: toValue(valueId) });
        },
    };
}
