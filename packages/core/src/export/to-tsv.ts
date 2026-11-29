// `toTsv(table, options?)` (D11): tab-separated values, one line per row, ending with `\n`, the last
// one too. A tab, a line feed, a carriage return or a backslash inside a value is escaped (`\t`,
// `\n`, `\r`, `\\`), so every line is a row and every tab a column.
import type { PivotTableData } from "../state/queries";
import { type ExportOptions, tableRows } from "./table-rows";

const ESCAPES: Readonly<Record<string, string>> = {
    "\t": "\\t",
    "\n": "\\n",
    "\r": "\\r",
    "\\": "\\\\",
};

const escaped = (field: string) =>
    field.replace(/[\t\n\r\\]/g, (char) => ESCAPES[char] ?? char);

/** The computed table (`get("table")`) as TSV text. */
export function toTsv(
    table: PivotTableData,
    options: ExportOptions = {},
): string {
    return tableRows(table, options)
        .map((row) => `${row.map(escaped).join("\t")}\n`)
        .join("");
}
