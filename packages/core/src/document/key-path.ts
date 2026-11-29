// A key path as one string (`JSON.stringify`), to find it in a set: the missing bucket `null` and
// the string `"null"` stay apart (D1).
import type { KeyPath } from "./pivot-table-types";

/** The string a key path is found by. */
export const keyOf = (path: KeyPath): string => JSON.stringify(path);
