import type {
    AggregatorKind,
    DefaultTypes,
    PivotTableTypes,
    Value,
} from "@fragiola/pivot-table";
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
    readonly state: ValueState<T>;
    /** its part attributes: spread them */
    readonly props: PartProps;
}

/** A value of the values area (the part hook of `PivotTable.Value`) on your own element. */
export function useValue<T extends PivotTableTypes = DefaultTypes>(
    valueId: string,
): UseValueResult<T> {
    const [attributes, value, kind] = useView(
        "useValue",
        `value:${valueId}`,
        ({ engine, model }) => {
            const value = model
                .get("pivot-table-json")
                .values.find((each) => each.id === valueId);
            return [
                engine.get("value-attributes-by", { valueId }),
                value,
                model
                    .get("aggregators")
                    .find((each) => each.id === value?.aggregator)?.kind,
            ] as const;
        },
    );
    return {
        state: { valueId, value: value as Value<T> | undefined, kind },
        props: domProps(attributes),
    };
}
