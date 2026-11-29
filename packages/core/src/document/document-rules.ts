// The rules a document and the commands keep alike (D3): a field takes only the areas it allows
// and never one when hidden; a value names an aggregator the model knows, with as many input
// fields as it reads. Each returns why not, or `undefined`.
import type { Aggregator } from "../aggregators/define-aggregator";
import type { FieldArea, FieldConfig } from "../fields/field-types";

/** What the rules read: the app's fields and the model's aggregators, by name. */
export interface Rules {
    readonly fields: ReadonlyMap<string, FieldConfig>;
    readonly aggregators: ReadonlyMap<string, Aggregator>;
}

/** Why `field` may not take `area`, if it may not. */
export function areaRefusal(
    rules: Rules,
    field: string,
    area: FieldArea,
): string | undefined {
    const config = rules.fields.get(field);
    if (config?.hidden) return `field "${field}" is hidden`;
    if (config?.areas && !config.areas.includes(area)) {
        return `field "${field}" is not allowed in ${area}`;
    }
    return undefined;
}

/** Why a value of `aggregator` over `fields` may not be, if it may not. */
export function valueRefusal(
    rules: Rules,
    aggregator: string,
    fields: readonly string[],
): string | undefined {
    const spec = rules.aggregators.get(aggregator);
    if (!spec) return `unknown aggregator "${aggregator}"`;
    if (fields.length !== spec.inputs) {
        return `aggregator "${aggregator}" reads ${spec.inputs} field${spec.inputs === 1 ? "" : "s"}, not ${fields.length}`;
    }
    for (const field of fields) {
        const refusal = areaRefusal(rules, field, "values");
        if (refusal) return refusal;
    }
    return undefined;
}
