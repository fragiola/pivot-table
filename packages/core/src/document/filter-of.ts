// A field's filter in the document's `filters`, read as an own property: a field may be named as
// a member of `Object.prototype` (`constructor`, `toString`), which is no filter (D2).
import type { Filter } from "./pivot-table-types";

/** `field`'s filter, `undefined` when it has none. */
export const filterOf = (
    filters: { readonly [field: string]: Filter },
    field: string,
): Filter | undefined =>
    Object.hasOwn(filters, field) ? filters[field] : undefined;
