import type {
    AggregatorInfo,
    DefaultTypes,
    FieldInfo,
    FieldName,
    PivotTableTypes,
    Value,
} from "@fragiola/pivot-table";
import * as React from "react";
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
    readonly state: ValueControlsState<T>;
    /** `value.set-aggregator` (its first fields kept; refused when it reads more than it has) */
    readonly setAggregator: (aggregator: string) => void;
    /** `value.set-fields` */
    readonly setFields: (fields: readonly FieldName<T>[]) => void;
    /** `value.move` to an index of the values */
    readonly move: (index: number) => void;
    /** `value.remove` */
    readonly remove: () => void;
}

/** A value's aggregator and input fields on your own selects and buttons. */
export function useValueControls<T extends PivotTableTypes = DefaultTypes>(
    valueId: string,
): UseValueControlsResult<T> {
    const { model } = usePivotTableContext("useValueControls");
    const state = useView(
        "useValueControls",
        `value-controls:${valueId}`,
        ({ model }) => {
            const value = model
                .get("pivot-table-json")
                .values.find((each) => each.id === valueId);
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
        },
    );
    const actions = React.useMemo(
        () => ({
            setAggregator: (aggregator: string) => {
                model.run("value.set-aggregator", { valueId, aggregator });
            },
            setFields: (fields: readonly string[]) => {
                model.run("value.set-fields", { valueId, fields: [...fields] });
            },
            move: (index: number) => {
                model.run("value.move", { valueId, index });
            },
            remove: () => {
                model.run("value.remove", { valueId });
            },
        }),
        [model, valueId],
    );
    return {
        state: state as unknown as ValueControlsState<T>,
        ...actions,
    };
}
