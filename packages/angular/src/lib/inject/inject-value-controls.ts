import { type Signal, untracked } from "@angular/core";
import type {
    AggregatorInfo,
    DefaultTypes,
    FieldInfo,
    FieldName,
    PivotTableTypes,
    Value,
} from "@fragiola/pivot-table";
import { injectContext, view } from "@fragiola/pivot-table-angular/internal";
import { getter, type ValueOrGetter } from "./internal";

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

/** What `injectValueControls` gives: the controls' state and the value commands. */
export interface InjectValueControlsResult<
    T extends PivotTableTypes = DefaultTypes,
> {
    readonly state: Signal<ValueControlsState<T>>;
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
 * A value's aggregator and input fields on your own selects and buttons (React's
 * `useValueControls`); `valueId` is a value or a getter.
 */
export function injectValueControls<T extends PivotTableTypes = DefaultTypes>(
    valueId: ValueOrGetter<string>,
): InjectValueControlsResult<T> {
    const context = injectContext("injectValueControls");
    const id = getter(valueId);
    const model = () => untracked(context.instance).model;
    const state = view(context, ({ model }) => {
        const current = id();
        const value = model
            .get("pivot-table-json")
            .values.find((each) => each.id === current);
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
        state: state as unknown as Signal<ValueControlsState<T>>,
        setAggregator: (aggregator) => {
            model().run("value.set-aggregator", {
                valueId: untracked(id),
                aggregator,
            });
        },
        setFields: (fields) => {
            model().run("value.set-fields", {
                valueId: untracked(id),
                fields: [...fields] as string[],
            });
        },
        move: (index) => {
            model().run("value.move", { valueId: untracked(id), index });
        },
        remove: () => {
            model().run("value.remove", { valueId: untracked(id) });
        },
    };
}
