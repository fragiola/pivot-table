/**
 * A value a record holds for a field, as the pivot table groups, filters and orders it (D1).
 * `null` is the missing bucket (a missing attribute, `null` or `undefined` in a record), distinct
 * from the string `"null"`.
 */
export type Scalar = string | number | boolean | null;
