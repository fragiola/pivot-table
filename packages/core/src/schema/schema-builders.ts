// From Query Builder (fragiola/query-builder, packages/core/src/schema/schema-builders.ts), same
// author and licence; with `num`, `scalar`, `anyOf` and `record`.
// Compact builders for the schemas of the document and the commands: each schema is built where it
// is read, from a few short calls. The builders keep their literal types, so the type tests read
// each schema back with `FromSchema` and compare it with its TypeScript type.
import type { JsonSchema, JsonValue } from "./json-schema";

type Extra = Omit<JsonSchema, "type">;

/** A string schema. */
export const str = <const X extends Extra = Record<never, never>>(extra?: X) =>
    ({ type: "string", ...extra }) as { readonly type: "string" } & X;

/** A non-empty string: an id or a name. */
export const id = () => str({ minLength: 1 });

/** A boolean schema. */
export const bool = () => ({ type: "boolean" }) as const;

/** A number schema. */
export const num = <const X extends Extra = Record<never, never>>(extra?: X) =>
    ({ type: "number", ...extra }) as { readonly type: "number" } & X;

/** An integer schema, 0 or more. */
export const index = () => ({ type: "integer", minimum: 0 }) as const;

/** One of the given values. */
export const oneOf = <const E extends readonly JsonValue[]>(...values: E) =>
    ({ enum: values }) as { readonly enum: E };

/** Any of the given schemas. */
export const anyOf = <const A extends readonly JsonSchema[]>(...schemas: A) =>
    ({ anyOf: schemas }) as { readonly anyOf: A };

/** A string, a number, a boolean or `null` (a record's value for a field, D1). */
export const scalar = () =>
    anyOf(str(), num(), bool(), { type: "null" } as const);

/** An array of `items`. */
export const arr = <const I extends JsonSchema>(items: I) =>
    ({ type: "array", items }) as { readonly type: "array"; readonly items: I };

/** Any JSON value. */
export const json = () => ({}) as const;

/** An object with these properties, every one required but the `optional` ones, and no other. */
export const obj = <
    const P extends { readonly [name: string]: JsonSchema },
    const O extends readonly (keyof P & string)[] = [],
>(
    properties: P,
    optional?: O,
) =>
    ({
        type: "object",
        properties,
        required: Object.keys(properties).filter(
            (name) => !optional?.includes(name),
        ),
        additionalProperties: false,
    }) as unknown as {
        readonly type: "object";
        readonly properties: P;
        readonly required: readonly Exclude<keyof P & string, O[number]>[];
        readonly additionalProperties: false;
    };

/** An object whose every key holds a value of `values` (a map by name). */
export const record = <const V extends JsonSchema>(values: V) =>
    ({ type: "object", additionalProperties: values }) as {
        readonly type: "object";
        readonly additionalProperties: V;
    };
