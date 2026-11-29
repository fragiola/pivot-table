import { builtInAggregators } from "../aggregators/built-in-aggregators";
import type { Aggregator } from "../aggregators/define-aggregator";
import type { FieldConfig } from "../fields/field-types";
import type { ValidationIssue } from "../schema/json-schema";
import type { Rules } from "./document-rules";
import { loadPivotTable } from "./load-pivot-table";

/** What `validatePivotTable` checks a document against: the model's aggregators and fields. */
export interface ValidateOptions {
    /** the root's built-ins when omitted */
    readonly aggregators?: readonly Aggregator[];
    readonly fields?: readonly FieldConfig[];
}

/** The model's rules from its options: its fields and aggregators by name. */
export const rulesOf = (options: ValidateOptions = {}): Rules => ({
    fields: new Map((options.fields ?? []).map((field) => [field.name, field])),
    aggregators: new Map(
        (options.aggregators ?? builtInAggregators).map((each) => [
            each.id,
            each,
        ]),
    ),
});

/**
 * The issues of a document (none when it is valid), each at its JSON path: its shape (the
 * document's JSON Schema) and, given the model's options, unknown aggregators, wrong numbers of
 * input fields, fields hidden or out of their areas.
 */
export function validatePivotTable(
    json: unknown,
    options?: ValidateOptions,
): readonly ValidationIssue[] {
    return loadPivotTable(json, rulesOf(options), () => "v").issues;
}
