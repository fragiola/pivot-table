// The document's JSON Schema (D1), built from the schema builders: the one description of a pivot
// table document, checked by `validatePivotTable` and tested equal to `PivotTableDocumentJson`.
// What a schema cannot say (an aggregator the model knows, its number of fields, duplicate ids) is
// the load's (`load-pivot-table.ts`).
import {
    anyOf,
    arr,
    bool,
    id,
    json,
    obj,
    oneOf,
    record,
    scalar,
} from "../schema/schema-builders";

/** A field's name. */
export const fieldName = id;

/** `"rows"` or `"cols"`. */
export const axisSchema = oneOf("rows", "cols");

/** `"asc"` or `"desc"`. */
export const directionSchema = oneOf("asc", "desc");

/** How an axis is ordered: by key, or by a value's totals. */
export const orderSchema = anyOf(
    obj({ by: oneOf("key"), direction: directionSchema }),
    obj({ by: oneOf("value"), valueId: id(), direction: directionSchema }),
);

/** A field's filter: the values left out, or the only ones kept. */
export const filterSchema = anyOf(
    obj({ exclude: arr(scalar()) }),
    obj({ include: arr(scalar()) }),
);

/** A group's key path. */
export const keyPathSchema = arr(scalar());

/** An aggregator's options: any JSON by name. */
export const optionsSchema = record(json());

/** `"compact"` or `"tabular"`. */
export const rowLayoutSchema = oneOf("compact", "tabular");

/** A value as JSON gives it. */
export const valueSchema = obj(
    {
        id: id(),
        aggregator: id(),
        fields: arr(fieldName()),
        options: optionsSchema,
    },
    ["id", "fields", "options"],
);

/** The pivot table document's JSON Schema: every field but `version` optional. */
export const pivotTableSchema = obj(
    {
        version: oneOf(1),
        rows: arr(fieldName()),
        cols: arr(fieldName()),
        values: arr(valueSchema),
        valuesAxis: axisSchema,
        filters: record(filterSchema),
        order: obj({ rows: orderSchema, cols: orderSchema }, ["rows", "cols"]),
        collapsed: obj({ rows: arr(keyPathSchema), cols: arr(keyPathSchema) }, [
            "rows",
            "cols",
        ]),
        totals: obj({ rows: bool(), cols: bool(), subtotals: bool() }, [
            "rows",
            "cols",
            "subtotals",
        ]),
        rowLayout: rowLayoutSchema,
    },
    [
        "rows",
        "cols",
        "values",
        "valuesAxis",
        "filters",
        "order",
        "collapsed",
        "totals",
        "rowLayout",
    ],
);
