// `toCsv(table, options?)` (D11): RFC 4180. A field holding the separator, a double quote, a
// carriage return or a line feed is quoted, its quotes doubled; records end with CRLF (the RFC's),
// the last one too.
import type { PivotTableData } from "../state/queries";
import { type ExportOptions, tableRows } from "./table-rows";

/** How `toCsv` writes the table. */
export interface CsvOptions extends ExportOptions {
    /** the field separator (`","` by default; `";"` where a comma is the decimal mark) */
    readonly separator?: string;
    /** the record terminator (`"\r\n"` by default) */
    readonly newline?: string;
}

/** The computed table (`get("table")`) as CSV text. */
export function toCsv(table: PivotTableData, options: CsvOptions = {}): string {
    const { separator = ",", newline = "\r\n" } = options;
    const quote = (field: string) =>
        field.includes(separator) || /["\r\n]/.test(field)
            ? `"${field.replaceAll('"', '""')}"`
            : field;
    return tableRows(table, options)
        .map((row) => row.map(quote).join(separator) + newline)
        .join("");
}
