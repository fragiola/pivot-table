import { type Signal, signal, untracked } from "@angular/core";
import type {
    DefaultTypes,
    FieldName,
    FieldValue,
    PivotTableTypes,
    Scalar,
} from "@fragiola/pivot-table";
import { injectContext, view } from "@fragiola/pivot-table-angular/internal";
import { getter, type ValueOrGetter } from "./internal";

/** What a field's filter menu shows. */
export interface FieldFilterState {
    /** the field's distinct values in its order (the search's, when there is one), with counts */
    readonly values: readonly FieldValue[];
    /** a filter applies to the field */
    readonly filtered: boolean;
    /** the search typed (the values that contain it, case folded) */
    readonly search: string;
}

/** What `injectFieldFilter` gives: the menu's state and its actions. */
export interface InjectFieldFilterResult {
    readonly state: Signal<FieldFilterState>;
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
 * A field's filter menu on your own controls (React's `useFieldFilter`: checkboxes, a search box,
 * "only" buttons): its values with their counts and whether each is kept, and the filter commands;
 * `field` is a value or a getter. What reads it renders again only when its field's values or
 * filter change.
 */
export function injectFieldFilter<T extends PivotTableTypes = DefaultTypes>(
    field: ValueOrGetter<FieldName<T>>,
): InjectFieldFilterResult {
    const context = injectContext("injectFieldFilter");
    const name = getter(field);
    const search = signal("");
    const model = () => untracked(context.instance).model;
    return {
        state: view(context, ({ model }): FieldFilterState => {
            const typed = search();
            return {
                values: model.get("field-values-by", {
                    field: name(),
                    ...(typed && { search: typed }),
                }),
                filtered: model.is("field-filtered", { field: name() }),
                search: typed,
            };
        }),
        toggle: (value) => {
            model().run("filter.toggle-value", {
                field: untracked(name),
                value,
            });
        },
        only: (value) => {
            model().run("filter.only", { field: untracked(name), value });
        },
        clear: () => {
            model().run("filter.clear", { field: untracked(name) });
        },
        setSearch: (next) => search.set(next),
    };
}
