// The roving focus over the grid (D6), as pure functions of the grid. The focus is an anchor: a
// row and a column of the grid, which may be inside a spanned stop, so moving out of a span keeps
// the row or column the focus came from (Data Grid's spans). The anchor is kept by what it points
// at (a head row, a header column, or a line by its kind, key and value), so it survives a
// recomputation: a line gone (its group collapsed, a filter, a field moved) falls back to its
// closest ancestor group's line, else to the same index, clamped.

import {
    type GridCell,
    gridIndex,
    lineId,
    stopAt,
    type TableGrid,
} from "../attributes/table-grid";
import { keyOf } from "../document/key-path";
import type { KeyPath } from "../document/pivot-table-types";
import type { GridPosition } from "./engine-types";

/** One side of an anchor: a header level (a head row, a header column), or a line. */
export type AnchorSide =
    | { readonly level: number }
    | {
          readonly id: string;
          readonly key: KeyPath;
          readonly valueId: string | null;
          readonly index: number;
      };

/** The focus, kept by what it points at. */
export interface Anchor {
    readonly row: AnchorSide;
    readonly col: AnchorSide;
}

/** The anchor of a grid position. */
export function anchorOf(grid: TableGrid, at: GridPosition): Anchor {
    const side = (
        index: number,
        levels: number,
        lines: TableGrid["rows"],
    ): AnchorSide => {
        const line = lines[index - levels];
        return index < levels || !line
            ? { level: index }
            : {
                  id: lineId(line),
                  key: line.key,
                  valueId: line.valueId,
                  index: index - levels,
              };
    };
    return {
        row: side(at.rowIndex, grid.headRowCount, grid.rows),
        col: side(at.colIndex, grid.headerColCount, grid.cols),
    };
}

/** Where one side of an anchor is in a grid. */
function resolveSide(
    side: AnchorSide,
    levels: number,
    lines: TableGrid["rows"],
    ids: ReadonlyMap<string, number>,
    keys: ReadonlyMap<string, number>,
): number {
    if ("level" in side) return Math.min(side.level, levels - 1);
    const found = ids.get(side.id);
    if (found !== undefined) return levels + found;
    // the line is gone: its closest ancestor's line (a collapsed group's), with the same value
    // (never the grand total: a line filtered out leaves the focus at its index instead)
    for (let n = side.key.length - 1; n >= 1; n--) {
        const at = keys.get(keyOf(side.key.slice(0, n)));
        if (at === undefined) continue;
        const sameValue = lines.findIndex(
            (line, i) =>
                i >= at &&
                line.valueId === side.valueId &&
                keyOf(line.key) === keyOf(side.key.slice(0, n)),
        );
        return levels + (sameValue >= 0 ? sameValue : at);
    }
    return lines.length === 0
        ? levels - 1
        : levels + Math.min(side.index, lines.length - 1);
}

/** Where an anchor is in a grid. */
export function resolveAnchor(grid: TableGrid, anchor: Anchor): GridPosition {
    const index = gridIndex(grid);
    return {
        rowIndex: resolveSide(
            anchor.row,
            grid.headRowCount,
            grid.rows,
            index.rowIds,
            index.rowKeys,
        ),
        colIndex: resolveSide(
            anchor.col,
            grid.headerColCount,
            grid.cols,
            index.colIds,
            index.colKeys,
        ),
    };
}

/** The first stop in row-major order from a position (forward or back), or `null`. */
function scan(
    grid: TableGrid,
    from: GridPosition,
    step: 1 | -1,
): GridPosition | null {
    const total = grid.rowCount * grid.colCount;
    for (
        let i = from.rowIndex * grid.colCount + from.colIndex;
        i >= 0 && i < total;
        i += step
    ) {
        const at = {
            rowIndex: Math.floor(i / grid.colCount),
            colIndex: i % grid.colCount,
        };
        if (stopAt(grid, at.rowIndex, at.colIndex)) return at;
    }
    return null;
}

/** The first stop of the grid. */
export const firstStop = (grid: TableGrid) =>
    scan(grid, { rowIndex: 0, colIndex: 0 }, 1);

/** A position on a stop: itself when it is one, else the next stop, else the previous. */
export const onStop = (grid: TableGrid, at: GridPosition) =>
    scan(grid, at, 1) ?? scan(grid, at, -1);

/** The first stop along a row or a column from `index`, by `step`, or `null`. */
function along(
    grid: TableGrid,
    fixed: number,
    index: number,
    step: 1 | -1,
    vertical: boolean,
): GridPosition | null {
    const end = vertical ? grid.rowCount : grid.colCount;
    for (let i = index; i >= 0 && i < end; i += step) {
        const at = vertical
            ? { rowIndex: i, colIndex: fixed }
            : { rowIndex: fixed, colIndex: i };
        if (stopAt(grid, at.rowIndex, at.colIndex)) return at;
    }
    return null;
}

/** The moves of the grid's keys (D6), from an anchor on a stop. */
export type Move =
    | "left"
    | "right"
    | "up"
    | "down"
    | "row-start"
    | "row-end"
    | "first"
    | "last"
    | "page-up"
    | "page-down";

/**
 * Where a move goes from an anchor (inside `stop`), or `null` when it cannot move. Moving out of a
 * span keeps the anchor's other side; the corner and empty slots are skipped.
 */
export function moveFrom(
    grid: TableGrid,
    anchor: GridPosition,
    stop: GridCell,
    move: Move,
    pageSize: number,
): GridPosition | null {
    const { rowIndex, colIndex } = anchor;
    switch (move) {
        case "right":
            return along(
                grid,
                rowIndex,
                stop.colIndex + stop.colSpan,
                1,
                false,
            );
        case "left":
            return along(grid, rowIndex, stop.colIndex - 1, -1, false);
        case "down":
            return along(grid, colIndex, stop.rowIndex + stop.rowSpan, 1, true);
        case "up":
            return along(grid, colIndex, stop.rowIndex - 1, -1, true);
        case "row-start":
            return along(grid, rowIndex, 0, 1, false);
        case "row-end":
            return along(grid, rowIndex, grid.colCount - 1, -1, false);
        case "first":
            return firstStop(grid);
        case "last":
            return scan(
                grid,
                { rowIndex: grid.rowCount - 1, colIndex: grid.colCount - 1 },
                -1,
            );
        case "page-down": {
            const to = Math.min(rowIndex + pageSize, grid.rowCount - 1);
            return (
                along(grid, colIndex, to, -1, true) ??
                along(grid, colIndex, to, 1, true)
            );
        }
        case "page-up": {
            const to = Math.max(rowIndex - pageSize, 0);
            return (
                along(grid, colIndex, to, 1, true) ??
                along(grid, colIndex, to, -1, true)
            );
        }
    }
}
