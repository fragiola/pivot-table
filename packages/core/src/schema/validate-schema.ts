// From Query Builder (fragiola/query-builder, packages/core/src/schema/validate-schema.ts), same
// author and licence; with `anyOf`, `maximum` and a schema for `additionalProperties`.
// The one validator of the package: the document and every command payload are checked against
// their JSON Schemas by it, so a schema is never written twice (as a schema and as hand-written
// checks). It knows the keywords the package's schemas use and follows no `$ref`.
import type { JsonSchema, ValidationIssue } from "./json-schema";

const typeOf = (value: unknown): string =>
    value === null
        ? "null"
        : Array.isArray(value)
          ? "array"
          : Number.isInteger(value)
            ? "integer"
            : typeof value;

/**
 * The issues of `value` against `schema` (none when it is valid), each at its JSON path. A child's
 * path is `path` and its `key`, joined only when it is needed (an issue, or a child of its own),
 * so a valid document builds no path strings.
 */
export function validateSchema(
    value: unknown,
    s: JsonSchema,
    path = "",
    issues: ValidationIssue[] = [],
    key?: string | number,
): ValidationIssue[] {
    const at = key === undefined ? () => path : () => `${path}/${key}`;
    const add = (message: string, name?: string) => {
        issues.push({ path: name ? `${at()}/${name}` : at(), message });
    };
    const type = typeOf(value);
    if (s.anyOf) {
        // valid when a branch fits; otherwise the issues of the branch closest to fitting (fewest
        // issues, none of them on the value itself), else one issue here
        let best: ValidationIssue[] | undefined;
        for (const branch of s.anyOf) {
            const found = validateSchema(value, branch, at());
            if (found.length === 0) return issues;
            const here = found.some((issue) => issue.path === at());
            if (!here && (!best || found.length < best.length)) best = found;
        }
        if (best) issues.push(...best);
        else add("does not match any allowed shape");
    } else if (s.enum && !s.enum.includes(value as never)) {
        add(`must be one of ${JSON.stringify(s.enum)}`);
    } else if (
        s.type &&
        type !== s.type &&
        !(s.type === "number" && type === "integer")
    ) {
        add(`must be a${/^[aeio]/.test(s.type) ? "n" : ""} ${s.type}`);
    } else if (typeof value === "number" && !Number.isFinite(value)) {
        add("must be a finite number");
    } else if (typeof value === "string" && value.length < (s.minLength ?? 0)) {
        add("must not be empty");
    } else if (typeof value === "number" && value < (s.minimum ?? -Infinity)) {
        add(`must be ${s.minimum} or more`);
    } else if (typeof value === "number" && value > (s.maximum ?? Infinity)) {
        add(`must be ${s.maximum} or less`);
    } else if (type === "array" && s.items) {
        const here = at();
        (value as unknown[]).forEach((item, i) => {
            validateSchema(item, s.items as JsonSchema, here, issues, i);
        });
    } else if (type === "object" && (s.properties || s.additionalProperties)) {
        const record = value as Record<string, unknown>;
        const properties = s.properties ?? {};
        for (const name of s.required ?? []) {
            if (record[name] === undefined) add("is required", name);
        }
        const other = s.additionalProperties;
        for (const name in record) {
            const property = Object.hasOwn(properties, name)
                ? properties[name]
                : typeof other === "object"
                  ? other
                  : undefined;
            if (!property) {
                if (other === false) add("is not allowed", name);
            } else if (record[name] !== undefined) {
                validateSchema(record[name], property, at(), issues, name);
            }
        }
    }
    return issues;
}
