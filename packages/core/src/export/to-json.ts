// `toJson(table)` (D11): the computed table as JSON text, raw values and all (lines, headers, cells),
// for a server, a file or a chart; `JSON.parse` gives `get("table")` back.
import type { PivotTableData } from "../state/queries";

/** The computed table (`get("table")`) as JSON text. */
export const toJson = (table: PivotTableData): string => JSON.stringify(table);
