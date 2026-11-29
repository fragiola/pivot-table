// The computed table (`get("table")`) laid out as rows of text, as the table shows it: the head's
// rows (one per column header level) over the row headers' columns, then one row per row line. A
// spanned header is written in its first slot, the slots it spans left empty (a spreadsheet's merged
// cells); the corner is empty. Every value is raw (D9): an app's `format` writes the labels (a
// total, the missing bucket, a value's name) and the numbers it wants.
import type { CellValue } from "../aggregators/define-aggregator";
import type { Cell, HeaderCell, VisibleLine } from "../compute/compute-types";
import type { Axis } from "../document/pivot-table-types";
import type { PivotTableData } from "../state/queries";

/** What a written slot holds, with its place in the table (0-based, from the top start). */
export type ExportItem =
    | {
          readonly part: "header-cell";
          readonly axis: Axis;
          readonly header: HeaderCell;
          readonly rowIndex: number;
          readonly colIndex: number;
      }
    | {
          readonly part: "cell";
          readonly cell: Cell;
          readonly row: VisibleLine;
          readonly col: VisibleLine;
          readonly rowIndex: number;
          readonly colIndex: number;
      };

/** How the table's values are written. */
export interface ExportOptions {
    /**
     * The text of a header or a cell. A header's value is its key's last part (`null` for a
     * total), a value header's its value id; a cell's is its raw value. By default: `null` is
     * empty, a list is its items joined with `", "`, anything else `String(value)`.
     */
    readonly format?: (value: CellValue, item: ExportItem) => string;
    /**
     * Prefix with `'` a text starting with `=`, `+`, `-`, `@`, a tab or a carriage return (a
     * spreadsheet would run it as a formula); a number's text is left as is. Off by default.
     */
    readonly guardFormulas?: boolean;
}

/** The default text of a raw value. */
export function textOf(value: CellValue): string {
    if (value === null) return "";
    if (Array.isArray(value)) return value.map(textOf).join(", ");
    return String(value);
}

const FORMULA = /^[=+\-@\t\r]/;

/** A header's raw value: its value id, else its key's last part (`null` for a total). */
const headerValue = (header: HeaderCell): CellValue =>
    header.kind === "value" ? header.valueId : (header.key.at(-1) ?? null);

/** The table as rows of text, every row as wide as the table. */
export function tableRows(
    table: PivotTableData,
    options: ExportOptions = {},
): string[][] {
    const { format = textOf, guardFormulas = false } = options;
    const levels = (headers: readonly HeaderCell[]) =>
        headers.reduce((most, h) => Math.max(most, h.level + h.levels), 1);
    const headRows = levels(table.colHeaders);
    const headerCols = levels(table.rowHeaders);
    const width = headerCols + table.cols.length;
    const rows = Array.from({ length: headRows + table.rows.length }, () =>
        Array.from({ length: width }, () => ""),
    );
    const write = (value: CellValue, item: ExportItem) => {
        const text = format(value, item);
        const guarded =
            guardFormulas && typeof value !== "number" && FORMULA.test(text)
                ? `'${text}`
                : text;
        const row = rows[item.rowIndex];
        if (row) row[item.colIndex] = guarded;
    };
    for (const header of table.colHeaders) {
        write(headerValue(header), {
            part: "header-cell",
            axis: "cols",
            header,
            rowIndex: header.level,
            colIndex: headerCols + header.start,
        });
    }
    for (const header of table.rowHeaders) {
        write(headerValue(header), {
            part: "header-cell",
            axis: "rows",
            header,
            rowIndex: headRows + header.start,
            colIndex: header.level,
        });
    }
    table.cells.forEach((cells, r) => {
        const row = table.rows[r];
        if (!row) return;
        cells.forEach((cell, c) => {
            const col = table.cols[c];
            if (!cell || !col) return;
            write(cell.value, {
                part: "cell",
                cell,
                row,
                col,
                rowIndex: headRows + r,
                colIndex: headerCols + c,
            });
        });
    });
    return rows;
}
