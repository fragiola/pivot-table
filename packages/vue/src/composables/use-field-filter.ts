import type {
    DefaultTypes,
    FieldName,
    FieldValue,
    PivotTableTypes,
    Scalar,
} from "@fragiola/pivot-table";
import {
    type ComputedRef,
    type MaybeRefOrGetter,
    shallowRef,
    toValue,
} from "vue";
import { usePivotTableContext } from "../context";
import { useView } from "./internal";

/** What a field's filter menu shows. */
export interface FieldFilterState {
    /** the field's distinct values in its order (the search's, when there is one), with counts */
    readonly values: readonly FieldValue[];
    /** a filter applies to the field */
    readonly filtered: boolean;
    /** the search typed (the values that contain it, case folded) */
    readonly search: string;
}

/** What `useFieldFilter` gives: the menu's state and its actions. */
export interface UseFieldFilterResult {
    readonly state: ComputedRef<FieldFilterState>;
    /** keeps or leaves out a value (`filter.toggle-value`) */
    readonly toggle: (value: Scalar) => void;
    /** keeps that value only (`filter.only`) */
    readonly only: (value: Scalar) => void;
    /** keeps every value (`filter.clear`) */
    readonly clear: () => void;
    /** narrows the listed values (the filter stays) */
    readonly setSearch: (search: string) => void;
}

/**
 * A field's filter menu on your own controls (checkboxes, a search box, "only" buttons): its
 * values with their counts and whether each is kept, and the filter commands; `field` is a value,
 * a ref or a getter. What reads it renders again only when its field's values or filter change.
 */
export function useFieldFilter<T extends PivotTableTypes = DefaultTypes>(
    field: MaybeRefOrGetter<FieldName<T>>,
): UseFieldFilterResult {
    const { model } = usePivotTableContext("useFieldFilter");
    const search = shallowRef("");
    const state = useView("useFieldFilter", ({ model }): FieldFilterState => {
        const name = toValue(field);
        return {
            values: model.get("field-values-by", {
                field: name,
                ...(search.value && { search: search.value }),
            }),
            filtered: model.is("field-filtered", { field: name }),
            search: search.value,
        };
    });
    return {
        state,
        toggle: (value) => {
            model.run("filter.toggle-value", { field: toValue(field), value });
        },
        only: (value) => {
            model.run("filter.only", { field: toValue(field), value });
        },
        clear: () => {
            model.run("filter.clear", { field: toValue(field) });
        },
        setSearch: (next) => {
            search.value = next;
        },
    };
}
