// The value filters (D3): per field, the values left out or the only ones kept. An empty exclusion
// is no filter; an empty inclusion keeps nothing. Toggling a value of an unfiltered field leaves it
// out; `filter.only` keeps one value; `filter.clear` drops one field's filter or every one.
import { filterOf } from "../document/filter-of";
import { fieldName } from "../document/pivot-table-schema";
import type { Filter } from "../document/pivot-table-types";
import type { Scalar } from "../document/scalar";
import { anyOf, arr, obj, scalar } from "../schema/schema-builders";
import { freeze } from "../state/store";
import type { ModelCore } from "./define";
import { defineCommand, ok, setDocument, unknownField } from "./define";

const fieldResult = obj({ field: fieldName() });

/** The filters with `field`'s set to `filter` (`undefined`, or an empty exclusion, drops it). */
function setFilter(core: ModelCore, field: string, filter: Filter | undefined) {
    const { filters } = core.store.state.document;
    const next = { ...filters };
    if (!filter || ("exclude" in filter && filter.exclude.length === 0)) {
        if (!filterOf(filters, field)) return;
        delete next[field];
    } else {
        next[field] = freeze(
            "include" in filter
                ? { include: freeze([...new Set(filter.include)]) }
                : { exclude: freeze([...new Set(filter.exclude)]) },
        );
    }
    setDocument(core, { filters: freeze(next) });
}

/** `values` with `value` added, or taken out when it is there. */
const toggled = (values: readonly Scalar[], value: Scalar) =>
    values.includes(value)
        ? values.filter((each) => each !== value)
        : [...values, value];

export const filterSet = defineCommand({
    name: "filter.set",
    description:
        "Sets a field's filter: the values left out (`exclude`; an empty list is no filter) or the only values kept (`include`; an empty list keeps nothing). `null` is the missing value.",
    payloadSchema: anyOf(
        obj({ field: fieldName(), exclude: arr(scalar()) }),
        obj({ field: fieldName(), include: arr(scalar()) }),
    ),
    resultSchema: fieldResult,
    reduce(payload, core) {
        const missing = unknownField(core, payload.field, "/field");
        if (missing) return missing;
        setFilter(core, payload.field, payload);
        return ok({ field: payload.field });
    },
});

export const filterToggleValue = defineCommand({
    name: "filter.toggle-value",
    description:
        "Leaves a value of a field out of the table, or brings it back; on a field with no filter, leaves it out.",
    payloadSchema: obj({ field: fieldName(), value: scalar() }),
    resultSchema: fieldResult,
    reduce({ field, value }, core) {
        const missing = unknownField(core, field, "/field");
        if (missing) return missing;
        const filter = filterOf(core.store.state.document.filters, field);
        setFilter(
            core,
            field,
            filter && "include" in filter
                ? { include: toggled(filter.include, value) }
                : { exclude: toggled(filter?.exclude ?? [], value) },
        );
        return ok({ field });
    },
});

export const filterOnly = defineCommand({
    name: "filter.only",
    description: "Keeps only one value of a field.",
    payloadSchema: obj({ field: fieldName(), value: scalar() }),
    resultSchema: fieldResult,
    reduce({ field, value }, core) {
        const missing = unknownField(core, field, "/field");
        if (missing) return missing;
        const filter = filterOf(core.store.state.document.filters, field);
        if (
            !filter ||
            !("include" in filter) ||
            filter.include.length !== 1 ||
            filter.include[0] !== value
        ) {
            setFilter(core, field, { include: [value] });
        }
        return ok({ field });
    },
});

export const filterClear = defineCommand({
    name: "filter.clear",
    description:
        "Drops a field's filter, or every filter when no field is given.",
    payloadSchema: obj({ field: fieldName() }, ["field"]),
    resultSchema: obj({ fields: arr(fieldName()) }),
    reduce({ field }, core) {
        const { filters } = core.store.state.document;
        const fields =
            field === undefined
                ? Object.keys(filters)
                : filterOf(filters, field)
                  ? [field]
                  : [];
        if (fields.length > 0) {
            const next = { ...filters };
            for (const each of fields) delete next[each];
            setDocument(core, { filters: freeze(next) });
        }
        return ok({ fields });
    },
});
