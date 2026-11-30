import { computed, type Signal } from "@angular/core";
import type {
    AggregatorKind,
    DefaultTypes,
    PivotTableTypes,
    Value,
} from "@fragiola/pivot-table";
import {
    type Attributes,
    injectContext,
    type PivotTableContext,
    present,
    view,
} from "@fragiola/pivot-table-angular/internal";
import { getter, type ValueOrGetter } from "./internal";

/** What a value of the values area shows. */
export interface ValueState<T extends PivotTableTypes = DefaultTypes> {
    readonly valueId: string;
    /** the value (its aggregator, its input fields, its options); undefined once removed */
    readonly value: Value<T> | undefined;
    /** its aggregator's kind (a count, a number, a ratio, ...) */
    readonly kind: AggregatorKind | undefined;
}

/** What `injectValue` gives: the value's state, and its element's attributes. */
export interface InjectValueResult<T extends PivotTableTypes = DefaultTypes> {
    readonly state: Signal<ValueState<T>>;
    /** its part attributes, as the element takes them */
    readonly props: Signal<Attributes>;
}

/** @internal a value's snapshot: what `[pivotTableValue]` keeps on its host */
export function valueView<T extends PivotTableTypes>(
    context: PivotTableContext,
    valueId: () => string,
) {
    return view(context, ({ engine, model }) => {
        const id = valueId();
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
            attributes: present(
                engine.get("value-attributes-by", { valueId: id }),
            ),
            state,
        };
    });
}

/**
 * A value of the values area (React's `useValue`, the part of `[pivotTableValue]`) for a component
 * of yours; `valueId` is a value or a getter.
 */
export function injectValue<T extends PivotTableTypes = DefaultTypes>(
    valueId: ValueOrGetter<string>,
): InjectValueResult<T> {
    const snapshot = valueView<T>(
        injectContext("injectValue"),
        getter(valueId),
    );
    return {
        state: computed(() => snapshot().state),
        props: computed(() => snapshot().attributes),
    };
}
