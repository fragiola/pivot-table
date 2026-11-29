// What a derivation reads from a record: the field's raw value, before any datatype (a `derive`
// function receives the record as the app gave it, D2).

/** The record's value of `field` (`undefined` when it has none). */
export const fieldValue = (record: object, field: string): unknown =>
    (record as Record<string, unknown>)[field];
