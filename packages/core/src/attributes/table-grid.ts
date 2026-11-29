// The table as a grid of rows and columns (D6): the column headers' levels on top (the head), the
// row headers' levels on the start side, the cells in between, every header and cell placed at a
// row and column index (0-based, from the table's top start) with its spans. The keyboard moves
// over these coordinates, the parts carry them (`data-row-index`, `data-col-index`), and an
// adapter renders a row from `row-cells-by`. Built from the axes' views alone (no DOM), so a server
// render has it; it keeps its identity while the views and the row layout are the same.
import type {
    AxisView,
    HeaderCell,
    VisibleLine,
} from "../compute/compute-types";
import { weakSlot } from "../compute/memo";
import { keyOf } from "../document/key-path";
import type { Axis, RowLayout } from "../document/pivot-table-types";
import { freeze } from "../state/store";

/** The table's grid: its size, its head and header columns, and the axes it lays out. */
export interface TableGrid {
    readonly rowLayout: RowLayout;
    /** every row: the head's, then one per visible row line */
    readonly rowCount: number;
    /** every column: the row headers', then one per visible column line */
    readonly colCount: number;
    /** the head's rows: one per column header level */
    readonly headRowCount: number;
    /** the row headers' columns: one per row header level */
    readonly headerColCount: number;
    readonly rows: readonly VisibleLine[];
    readonly cols: readonly VisibleLine[];
    readonly rowHeaders: readonly HeaderCell[];
    readonly colHeaders: readonly HeaderCell[];
}

/** Where a part sits in the grid: its first row and column, and how many it spans. */
export interface GridPlace {
    readonly rowIndex: number;
    readonly colIndex: number;
    readonly rowSpan: number;
    readonly colSpan: number;
}

/** A part a row of the table renders: the corner, a header cell, or a value cell. */
export type GridCell =
    | (GridPlace & { readonly part: "corner" })
    | (GridPlace & {
          readonly part: "header-cell";
          readonly axis: Axis;
          /** its index in `get("row-headers")` or `get("col-headers")` */
          readonly index: number;
          readonly header: HeaderCell;
          /** a header cut by a window's start, repeated in the window's first line */
          readonly continued: boolean;
      })
    | (GridPlace & {
          readonly part: "cell";
          /** its row line's and column line's indexes in `visible-rows` and `visible-cols` */
          readonly row: number;
          readonly col: number;
      });

/** The lines a window renders (virtualization): the first row line, and the column lines. */
export interface GridWindow {
    readonly rowStart?: number;
    readonly colStart?: number;
    /** past the last column line rendered */
    readonly colEnd?: number;
}

/** The levels an axis' headers take across it (at least one). */
const levelsOf = (headers: readonly HeaderCell[]) =>
    headers.reduce((most, h) => Math.max(most, h.level + h.levels), 1);

/** Lays out the table from its axes. */
export function buildGrid(
    rows: AxisView,
    cols: AxisView,
    rowLayout: RowLayout,
): TableGrid {
    const headRowCount = levelsOf(cols.headers);
    const headerColCount = levelsOf(rows.headers);
    return freeze({
        rowLayout,
        rowCount: headRowCount + rows.lines.length,
        colCount: headerColCount + cols.lines.length,
        headRowCount,
        headerColCount,
        rows: rows.lines,
        cols: cols.lines,
        rowHeaders: rows.headers,
        colHeaders: cols.headers,
    });
}

/** A header's place in the grid. */
export function headerPlace(
    grid: TableGrid,
    axis: Axis,
    header: HeaderCell,
): GridPlace {
    return axis === "cols"
        ? {
              rowIndex: header.level,
              colIndex: grid.headerColCount + header.start,
              rowSpan: header.levels,
              colSpan: header.span,
          }
        : {
              rowIndex: grid.headRowCount + header.start,
              colIndex: header.level,
              rowSpan: header.span,
              colSpan: header.levels,
          };
}

/** The grid's lookups, made once per grid: what covers each header slot, and the lines by id. */
interface GridIndex {
    /** per head row and column line: the column header covering it (-1: none) */
    readonly colSlots: Int32Array;
    /** per row line and header column: the row header covering it (-1: none) */
    readonly rowSlots: Int32Array;
    /** the column headers on each head row, in order */
    readonly colHeadersAt: readonly (readonly number[])[];
    /** the row headers starting on each row line, in order */
    readonly rowHeadersAt: readonly (readonly number[])[];
    readonly rowIds: ReadonlyMap<string, number>;
    readonly colIds: ReadonlyMap<string, number>;
    /** the first line of each key, for a line gone (its group collapsed) */
    readonly rowKeys: ReadonlyMap<string, number>;
    readonly colKeys: ReadonlyMap<string, number>;
    readonly rowCells: Map<number, { id: string; cells: readonly GridCell[] }>;
}

const indexes = new WeakMap<TableGrid, GridIndex>();

/** A line's identity across recomputations: its kind, its key and its value. */
export const lineId = (line: VisibleLine): string =>
    `${line.kind}\u0000${keyOf(line.key)}\u0000${line.valueId ?? ""}`;

function idsOf(lines: readonly VisibleLine[]) {
    const ids = new Map<string, number>();
    const keys = new Map<string, number>();
    lines.forEach((line, i) => {
        ids.set(lineId(line), i);
        const key = keyOf(line.key);
        if (!keys.has(key)) keys.set(key, i);
    });
    return { ids, keys };
}

/** The grid's lookups. */
export function gridIndex(grid: TableGrid): GridIndex {
    return weakSlot(indexes, grid, () => {
        const nCols = grid.cols.length;
        const colSlots = new Int32Array(grid.headRowCount * nCols).fill(-1);
        const rowSlots = new Int32Array(
            grid.rows.length * grid.headerColCount,
        ).fill(-1);
        const colHeadersAt: number[][] = Array.from(
            { length: grid.headRowCount },
            () => [],
        );
        const rowHeadersAt: number[][] = grid.rows.map(() => []);
        grid.colHeaders.forEach((h, i) => {
            colHeadersAt[h.level]?.push(i);
            for (let r = h.level; r < h.level + h.levels; r++) {
                colSlots.fill(
                    i,
                    r * nCols + h.start,
                    r * nCols + h.start + h.span,
                );
            }
        });
        grid.rowHeaders.forEach((h, i) => {
            rowHeadersAt[h.start]?.push(i);
            for (let line = h.start; line < h.start + h.span; line++) {
                const at = line * grid.headerColCount;
                rowSlots.fill(i, at + h.level, at + h.level + h.levels);
            }
        });
        for (const list of rowHeadersAt) {
            list.sort(
                (a, b) =>
                    (grid.rowHeaders[a]?.level ?? 0) -
                    (grid.rowHeaders[b]?.level ?? 0),
            );
        }
        const rows = idsOf(grid.rows);
        const cols = idsOf(grid.cols);
        return {
            colSlots,
            rowSlots,
            colHeadersAt,
            rowHeadersAt,
            rowIds: rows.ids,
            colIds: cols.ids,
            rowKeys: rows.keys,
            colKeys: cols.keys,
            rowCells: new Map(),
        };
    });
}

/** The header cell part of a header, cut by a window's first line along its axis. */
function headerCell(
    grid: TableGrid,
    axis: Axis,
    index: number,
    from = 0,
): GridCell {
    const header = (axis === "cols" ? grid.colHeaders : grid.rowHeaders)[
        index
    ] as HeaderCell;
    const place = headerPlace(grid, axis, header);
    const cut = Math.max(0, from - header.start);
    return freeze({
        part: "header-cell",
        axis,
        index,
        header,
        continued: cut > 0,
        ...place,
        ...(axis === "cols"
            ? { colIndex: place.colIndex + cut, colSpan: place.colSpan - cut }
            : { rowIndex: place.rowIndex + cut, rowSpan: place.rowSpan - cut }),
    });
}

/** The corner's place: the head's rows by the header columns. */
export const cornerPlace = (grid: TableGrid): GridPlace => ({
    rowIndex: 0,
    colIndex: 0,
    rowSpan: grid.headRowCount,
    colSpan: grid.headerColCount,
});

/**
 * The part at a row and column of the grid (the one covering it), or `null` (the corner, which
 * is no stop, or a place out of the grid).
 */
export function stopAt(
    grid: TableGrid,
    rowIndex: number,
    colIndex: number,
): GridCell | null {
    if (
        rowIndex < 0 ||
        colIndex < 0 ||
        rowIndex >= grid.rowCount ||
        colIndex >= grid.colCount
    ) {
        return null;
    }
    const { headRowCount, headerColCount } = grid;
    const index = gridIndex(grid);
    if (rowIndex < headRowCount) {
        if (colIndex < headerColCount) return null;
        const at =
            index.colSlots[
                rowIndex * grid.cols.length + colIndex - headerColCount
            ] ?? -1;
        return at < 0 ? null : headerCell(grid, "cols", at);
    }
    const line = rowIndex - headRowCount;
    if (colIndex < headerColCount) {
        const at = index.rowSlots[line * headerColCount + colIndex] ?? -1;
        return at < 0 ? null : headerCell(grid, "rows", at);
    }
    return freeze({
        part: "cell",
        row: line,
        col: colIndex - headerColCount,
        rowIndex,
        colIndex,
        rowSpan: 1,
        colSpan: 1,
    });
}

/**
 * The parts a row of the grid renders, in order: on the head's first row the corner, then each
 * column header of the row's level; on a body row its row headers (those starting on it, and on a
 * window's first line those cut by it), then a cell per column line. A window keeps the column
 * lines in `[colStart, colEnd)`, a column header cut by `colStart` starting there.
 */
export function rowCells(
    grid: TableGrid,
    rowIndex: number,
    range: GridWindow = {},
): readonly GridCell[] {
    const index = gridIndex(grid);
    const colStart = Math.max(0, range.colStart ?? 0);
    const colEnd = Math.min(grid.cols.length, range.colEnd ?? Infinity);
    const rowStart = range.rowStart ?? 0;
    const id = `${rowStart}:${colStart}:${colEnd}`;
    const cached = index.rowCells.get(rowIndex);
    if (cached?.id === id) return cached.cells;
    const cells: GridCell[] = [];
    if (rowIndex >= 0 && rowIndex < grid.headRowCount) {
        if (rowIndex === 0) {
            cells.push(freeze({ part: "corner", ...cornerPlace(grid) }));
        }
        for (const at of index.colHeadersAt[rowIndex] ?? []) {
            const h = grid.colHeaders[at] as HeaderCell;
            if (h.start + h.span > colStart && h.start < colEnd) {
                cells.push(headerCell(grid, "cols", at, colStart));
            }
        }
    } else if (rowIndex < grid.rowCount) {
        const line = rowIndex - grid.headRowCount;
        const starting = index.rowHeadersAt[line] ?? [];
        // on a window's first line, the headers it cuts (each level's, in order)
        const heads =
            line === rowStart && line > 0
                ? [
                      ...new Set(
                          Array.from(
                              { length: grid.headerColCount },
                              (_, level) =>
                                  index.rowSlots[
                                      line * grid.headerColCount + level
                                  ] ?? -1,
                          ).filter((at) => at >= 0),
                      ),
                  ]
                : starting;
        for (const at of heads) {
            cells.push(headerCell(grid, "rows", at, rowStart));
        }
        for (let col = colStart; col < colEnd; col++) {
            cells.push(
                freeze({
                    part: "cell",
                    row: line,
                    col,
                    rowIndex,
                    colIndex: grid.headerColCount + col,
                    rowSpan: 1,
                    colSpan: 1,
                }),
            );
        }
    }
    const frozen = freeze(cells);
    index.rowCells.set(rowIndex, { id, cells: frozen });
    return frozen;
}
