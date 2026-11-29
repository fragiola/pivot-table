// From Query Builder (fragiola/query-builder, packages/core/src/schema/json-schema.ts), same author
// and licence; `additionalProperties` may be a schema (the document's filters, a value's options).
// The subset of JSON Schema (2020-12) the pivot table's schemas use and its validator checks.

/** A JSON value. */
export type JsonValue =
    | string
    | number
    | boolean
    | null
    | readonly JsonValue[]
    | { readonly [key: string]: JsonValue };

/** The JSON Schema types the validator knows. */
export type JsonSchemaType =
    | "object"
    | "array"
    | "string"
    | "number"
    | "integer"
    | "boolean"
    | "null";

/** A JSON Schema of the subset (other keywords may be present; they are ignored). */
export interface JsonSchema {
    readonly $schema?: string;
    readonly description?: string;
    readonly type?: JsonSchemaType;
    readonly properties?: { readonly [name: string]: JsonSchema };
    readonly required?: readonly string[];
    /** `false` forbids other keys; a schema checks every other key's value */
    readonly additionalProperties?: boolean | JsonSchema;
    readonly enum?: readonly JsonValue[];
    readonly items?: JsonSchema;
    readonly anyOf?: readonly JsonSchema[];
    readonly minLength?: number;
    readonly minimum?: number;
    readonly maximum?: number;
}

/** A problem found in a JSON value, at its JSON path (`/values/0/aggregator`). */
export interface ValidationIssue {
    readonly path: string;
    readonly message: string;
}
