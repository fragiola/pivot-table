import type {
    DefaultTypes,
    FieldName,
    FieldValue,
    PivotTableTypes,
    Scalar,
} from "@fragiola/pivot-table";
import * as React from "react";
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
    readonly state: FieldFilterState;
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
 * values with their counts and whether each is kept, and the filter commands. It renders again only
 * when its field's values or filter change.
 */
export function useFieldFilter<T extends PivotTableTypes = DefaultTypes>(
    field: FieldName<T>,
): UseFieldFilterResult {
    const { model } = usePivotTableContext("useFieldFilter");
    const [search, setSearch] = React.useState("");
    const [values, filtered] = useView(
        "useFieldFilter",
        `filter:${field}:${search}`,
        ({ model }) =>
            [
                model.get("field-values-by", {
                    field,
                    ...(search && { search }),
                }),
                model.is("field-filtered", { field }),
            ] as const,
    );
    const actions = React.useMemo(
        () => ({
            toggle: (value: Scalar) => {
                model.run("filter.toggle-value", { field, value });
            },
            only: (value: Scalar) => {
                model.run("filter.only", { field, value });
            },
            clear: () => {
                model.run("filter.clear", { field });
            },
        }),
        [model, field],
    );
    return {
        state: { values, filtered, search },
        ...actions,
        setSearch,
    };
}
