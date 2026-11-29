// Loads a document (D1): its shape against the JSON Schema, then what a schema cannot say (an
// aggregator the model knows and its number of fields, a field on one axis only and in an area it
// allows, unique value ids, an order by a value that exists, a collapsed group that is not a
// leaf), each issue at its JSON path. Defaults fill every optional field and missing value ids are
// generated, so the document the model holds is whole and frozen.
import type { ValidationIssue } from "../schema/json-schema";
import { validateSchema } from "../schema/validate-schema";
import { areaRefusal, type Rules, valueRefusal } from "./document-rules";
import { pivotTableSchema } from "./pivot-table-schema";
import type {
    Axis,
    Order,
    PivotTableDocument,
    PivotTableDocumentJson,
    Value,
} from "./pivot-table-types";

/** The order an axis has by default: its keys, ascending. */
export const KEY_ORDER: Order = Object.freeze({ by: "key", direction: "asc" });

/** A deep freeze of a fresh JSON value. */
export function deepFreeze<V>(value: V): V {
    if (value && typeof value === "object" && !Object.isFrozen(value)) {
        for (const each of Object.values(value)) deepFreeze(each);
        Object.freeze(value);
    }
    return value;
}

/** What `loadPivotTable` returns: the whole document, and the issues (none when valid). */
export interface Loaded {
    readonly document: PivotTableDocument;
    readonly issues: readonly ValidationIssue[];
}

/** The document a valid JSON gives, defaults filled, and every issue of an invalid one. */
export function loadPivotTable(
    json: unknown,
    rules: Rules,
    createId: (taken: ReadonlySet<string>) => string,
): Loaded {
    const issues = validateSchema(json, pivotTableSchema);
    if (issues.length > 0) {
        return { document: undefined as never, issues };
    }
    const input = json as PivotTableDocumentJson;
    const taken = new Set<string>();
    for (const [i, value] of (input.values ?? []).entries()) {
        if (value.id === undefined) continue;
        if (taken.has(value.id)) {
            issues.push({
                path: `/values/${i}/id`,
                message: `duplicates the id "${value.id}"`,
            });
        }
        taken.add(value.id);
    }
    const values: Value[] = (input.values ?? []).map((value, i) => {
        const fields = value.fields ?? [];
        const refusal = valueRefusal(rules, value.aggregator, fields);
        if (refusal) issues.push({ path: `/values/${i}`, message: refusal });
        const id = value.id ?? createId(taken);
        taken.add(id);
        return {
            id,
            aggregator: value.aggregator,
            fields: [...fields],
            ...(value.options && { options: structuredClone(value.options) }),
        };
    });
    const placed = new Map<string, Axis>();
    for (const axis of ["rows", "cols"] as const) {
        for (const [i, field] of (input[axis] ?? []).entries()) {
            const path = `/${axis}/${i}`;
            const already = placed.get(field);
            if (already) {
                issues.push({
                    path,
                    message: `field "${field}" is already on the ${already}`,
                });
            }
            placed.set(field, axis);
            const refusal = areaRefusal(rules, field, axis);
            if (refusal) issues.push({ path, message: refusal });
        }
    }
    const order = {
        rows: input.order?.rows ?? KEY_ORDER,
        cols: input.order?.cols ?? KEY_ORDER,
    };
    for (const axis of ["rows", "cols"] as const) {
        const each = order[axis];
        if (each.by === "value" && !values.some((v) => v.id === each.valueId)) {
            issues.push({
                path: `/order/${axis}/valueId`,
                message: `no value "${each.valueId}"`,
            });
        }
        for (const [i, key] of (input.collapsed?.[axis] ?? []).entries()) {
            if (key.length === 0 || key.length >= (input[axis] ?? []).length) {
                issues.push({
                    path: `/collapsed/${axis}/${i}`,
                    message:
                        key.length === 0
                            ? "the total cannot be collapsed"
                            : "a leaf group cannot be collapsed",
                });
            }
        }
    }
    const doc: PivotTableDocument = deepFreeze({
        version: 1,
        rows: [...(input.rows ?? [])],
        cols: [...(input.cols ?? [])],
        values,
        valuesAxis: input.valuesAxis ?? "cols",
        filters: structuredClone(input.filters ?? {}),
        order: structuredClone(order),
        collapsed: {
            rows: structuredClone(input.collapsed?.rows ?? []),
            cols: structuredClone(input.collapsed?.cols ?? []),
        },
        totals: {
            rows: input.totals?.rows ?? true,
            cols: input.totals?.cols ?? true,
            subtotals: input.totals?.subtotals ?? true,
        },
        rowLayout: input.rowLayout ?? "compact",
    });
    return { document: doc, issues };
}
