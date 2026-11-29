// The records a model reads (D2): an array of objects as given (never copied), or an array of
// arrays whose first row is the header, turned into objects once: a short row is padded with the
// missing value, a long one truncated. Each record's shape is checked, never its values.
import type { ValidationIssue } from "../schema/json-schema";

/** A record as the core reads it: its fields by name. */
export type RecordObject = Readonly<Record<string, unknown>>;

/** The records as objects, or the issue of the first record that is neither an object nor a row. */
export function normalizeRecords(
    input: unknown,
    path = "",
):
    | { readonly records: readonly RecordObject[]; readonly issue?: undefined }
    | { readonly issue: ValidationIssue } {
    if (!Array.isArray(input)) {
        return { issue: { path, message: "must be an array" } };
    }
    const rows = Array.isArray(input[0]);
    for (const [i, record] of input.entries()) {
        const fits = rows
            ? Array.isArray(record)
            : typeof record === "object" &&
              record !== null &&
              !Array.isArray(record);
        if (!fits) {
            return {
                issue: {
                    path: `${path}/${i}`,
                    message: rows
                        ? "must be an array, as the header row is"
                        : "must be an object",
                },
            };
        }
    }
    if (!rows) return { records: input as RecordObject[] };
    const header = (input[0] as unknown[]).map(String);
    const records = (input as unknown[][]).slice(1).map((row) => {
        const record: Record<string, unknown> = {};
        for (const [i, name] of header.entries()) record[name] = row[i] ?? null;
        return Object.freeze(record);
    });
    return { records: Object.freeze(records) };
}
