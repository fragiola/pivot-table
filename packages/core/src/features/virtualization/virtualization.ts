// The virtualization feature (D10): each engine renders a window of the table's row lines and
// column lines instead of all of them, so a table of a hundred thousand rows scrolls and navigates
// like a small one. The window is the lines in view plus `overscan` on each side; sizes are given,
// or estimated and then measured once per line (kept by the line's identity) after the adapter's
// render; the head and the row headers stay in view by structural style (sticky), spacers stand for
// the lines left out. A tabular row header cut by the window's start is repeated in its first line
// (`row-cells-by` with the window, `data-continued`); ARIA counts and indexes say where each part
// is (`aria-rowcount`, `aria-colcount`, `aria-rowindex`, `aria-colindex`). Moving the focus past the
// window scrolls it into view; PageUp and PageDown move by the rows in view. The window reads the
// cells through `row-cells-by` only, never the whole matrix (the `table` read). Every DOM access goes
// through the root's document and window: the scroll element's `scroll` event and its window's
// `ResizeObserver`. The column offset is the scroll from the inline start: right to left, a
// scroller's `scrollLeft` runs from 0 down to a negative end, so it is read and written negated.
import { lineId, type TableGrid } from "../../attributes/table-grid";
import { directionOf } from "../../engine/direction";
import { spacerStyle, stickyStyle } from "../../engine/structural-style";
import { defineFeature } from "../define-feature";
import type { Feature, NoKeys } from "../feature-types";
import { AxisSizes, type AxisWindow } from "./axis-sizes";

export type { AxisWindow } from "./axis-sizes";

/** The window of the table: its row lines and column lines rendered. */
export interface VirtualWindow {
    /** row lines (indexes in `visible-rows`) */
    readonly rows: AxisWindow;
    /** column lines (indexes in `visible-cols`) */
    readonly cols: AxisWindow;
}

/** The options of `virtualization()`. */
export interface VirtualizationOptions {
    /** every row line's exact size (px): rows are never measured */
    readonly rowSize?: number;
    /** every column line's exact size (px): columns are never measured */
    readonly colSize?: number;
    /** a row line's size until it is measured (default 32) */
    readonly estimateRowSize?: number;
    /** a column line's size until it is measured (default 96) */
    readonly estimateColSize?: number;
    /** how many lines are rendered past each edge of the view (default 4) */
    readonly overscan?: number;
    /** the element that scrolls the table (default: the root) */
    readonly scrollElement?: () => HTMLElement | null | undefined;
    /** the view's size while the scroll element has none (a server render, a test without layout) */
    readonly initialViewport?: {
        readonly width: number;
        readonly height: number;
    };
}

/** The feature's engine reads. */
export interface VirtualizationGet {
    "virtual-window": { payload: undefined; result: VirtualWindow };
}

const ROW = '[data-pivot-table-part="row"]';
const CELL =
    '[data-pivot-table-part="cell"],[data-pivot-table-part="header-cell"]';

/** The scroll from the inline start as `scrollLeft`, and back: negated right to left. */
const inline = (element: Element, offset: number) =>
    directionOf(element) === "rtl" ? 0 - offset : offset;

const idsCache = new WeakMap<readonly unknown[], readonly string[]>();
/** The ids of an axis' lines, made once per lines array. */
function idsOf(lines: TableGrid["rows"]): readonly string[] {
    let ids = idsCache.get(lines);
    if (!ids) {
        ids = lines.map(lineId);
        idsCache.set(lines, ids);
    }
    return ids;
}

/** The virtualization of the table's rows and columns. */
export function virtualization(
    options: VirtualizationOptions = {},
): Feature<NoKeys, NoKeys, NoKeys, NoKeys, VirtualizationGet> {
    return defineFeature<{ engineGet: VirtualizationGet }>({
        name: "virtualization",
        engine(kit) {
            const overscan = options.overscan ?? 4;
            const rows = new AxisSizes(
                options.rowSize,
                options.estimateRowSize ?? 32,
            );
            const cols = new AxisSizes(
                options.colSize,
                options.estimateColSize ?? 96,
            );
            let scroll = { top: 0, left: 0 };
            let viewport = {
                width: options.initialViewport?.width ?? 0,
                height: options.initialViewport?.height ?? 0,
            };
            /** the head's height, and each header column's width, once measured */
            let headSize = 0;
            let headerWidths: number[] = [];
            /** the head rows and header columns they were measured for */
            let measuredFor = "";
            let last: { key: unknown[]; current: VirtualWindow } | undefined;
            let scroller: HTMLElement | undefined;

            const sync = (grid: TableGrid) => {
                rows.setLines(idsOf(grid.rows));
                cols.setLines(idsOf(grid.cols));
            };
            const headerWidth = (levels: number) =>
                headerWidths.slice(0, levels).reduce((sum, w) => sum + w, 0);
            const views = (grid: TableGrid) => ({
                rows: {
                    offset: scroll.top,
                    size: viewport.height - headSize,
                    overscan,
                },
                cols: {
                    offset: scroll.left,
                    size: viewport.width - headerWidth(grid.headerColCount),
                    overscan,
                },
            });
            const windowOf = (): VirtualWindow => {
                const grid = kit.grid();
                sync(grid);
                const view = views(grid);
                const key = [
                    grid,
                    view.rows.offset,
                    view.rows.size,
                    view.cols.offset,
                    view.cols.size,
                    rows.offsetOf(Infinity),
                    cols.offsetOf(Infinity),
                ];
                if (last?.key.every((each, i) => each === key[i])) {
                    return last.current;
                }
                const current = Object.freeze({
                    rows: Object.freeze(rows.windowOf(view.rows)),
                    cols: Object.freeze(cols.windowOf(view.cols)),
                });
                // a window equal to the last keeps its identity
                const same =
                    last &&
                    (["rows", "cols"] as const).every((axis) =>
                        (
                            [
                                "start",
                                "end",
                                "before",
                                "after",
                                "total",
                            ] as const
                        ).every(
                            (field) =>
                                last?.current[axis][field] ===
                                current[axis][field],
                        ),
                    );
                last = { key, current: same && last ? last.current : current };
                return last.current;
            };
            /** Tells the adapters when the window changed. */
            const refresh = () => {
                const before = last?.current;
                if (windowOf() !== before) kit.changed();
            };
            const inWindow = (line: number, axis: AxisWindow) =>
                line >= axis.start && line < axis.end;

            return {
                get: { "virtual-window": windowOf },
                reveal({ rowIndex, colIndex }) {
                    const grid = kit.grid();
                    sync(grid);
                    const view = views(grid);
                    const line = rowIndex - grid.headRowCount;
                    const col = colIndex - grid.headerColCount;
                    const next = {
                        top:
                            line >= 0
                                ? rows.revealOffset(line, view.rows)
                                : scroll.top,
                        left:
                            col >= 0
                                ? cols.revealOffset(col, view.cols)
                                : scroll.left,
                    };
                    if (next.top === scroll.top && next.left === scroll.left) {
                        return;
                    }
                    scroll = next;
                    if (scroller) {
                        scroller.scrollTop = next.top;
                        scroller.scrollLeft = inline(scroller, next.left);
                    }
                    refresh();
                },
                tabStop(active) {
                    const grid = kit.grid();
                    const current = windowOf();
                    const line = active.rowIndex - grid.headRowCount;
                    const col = active.colIndex - grid.headerColCount;
                    return {
                        rowIndex:
                            line >= 0 && !inWindow(line, current.rows)
                                ? grid.headRowCount + current.rows.start
                                : active.rowIndex,
                        colIndex:
                            col >= 0 && !inWindow(col, current.cols)
                                ? grid.headerColCount + current.cols.start
                                : active.colIndex,
                    };
                },
                pageSize() {
                    const grid = kit.grid();
                    sync(grid);
                    const view = views(grid).rows;
                    if (!(view.size > 0)) return undefined;
                    const first = rows.indexAt(view.offset);
                    const lastLine = rows.indexAt(
                        view.offset + view.size - 0.5,
                    );
                    return Math.max(1, lastLine - first);
                },
                attributes(part, _payload, attributes, base) {
                    const grid = kit.grid();
                    if (part === "table") {
                        attributes["aria-rowcount"] = grid.rowCount;
                        attributes["aria-colcount"] = grid.colCount;
                    } else if (part === "row") {
                        attributes["aria-rowindex"] =
                            Number(base["data-row-index"]) + 1;
                    } else if (part === "cell" || part === "header-cell") {
                        attributes["aria-colindex"] =
                            Number(base["data-col-index"]) + 1;
                    } else if (part === "corner") {
                        attributes["aria-colindex"] = 1;
                    }
                },
                styleOf(request) {
                    if (request.part === "head") return stickyStyle("block", 0);
                    if (request.part === "corner") {
                        return stickyStyle("inline", 0);
                    }
                    if (
                        request.part === "header-cell" &&
                        request.axis === "rows"
                    ) {
                        const header = kit.grid().rowHeaders[request.index];
                        return (
                            header &&
                            stickyStyle("inline", headerWidth(header.level))
                        );
                    }
                    if (request.part === "spacer") {
                        const axis = windowOf()[request.axis];
                        return spacerStyle(request.axis, axis[request.side]);
                    }
                    return undefined;
                },
                rendered() {
                    const root = kit.root();
                    if (!root) return;
                    const grid = kit.grid();
                    sync(grid);
                    let changed = false;
                    const shape = `${grid.headRowCount}:${grid.headerColCount}`;
                    if (shape !== measuredFor) {
                        measuredFor = shape;
                        headSize = 0;
                        headerWidths = [];
                    }
                    // the lines rendered that were never measured: one read each, once
                    let firstBody: Element | undefined;
                    let head = 0;
                    let headMeasured = headSize > 0;
                    for (const row of root.querySelectorAll(ROW)) {
                        const index = Number(
                            row.getAttribute("data-row-index"),
                        );
                        if (index < grid.headRowCount) {
                            if (!headMeasured) {
                                head += row.getBoundingClientRect().height;
                            }
                            continue;
                        }
                        firstBody ??= row;
                        const line = grid.rows[index - grid.headRowCount];
                        const id = line && lineId(line);
                        if (id && rows.needs(id)) {
                            changed =
                                rows.measure(
                                    id,
                                    row.getBoundingClientRect().height,
                                ) || changed;
                        }
                    }
                    if (!headMeasured && head > 0) {
                        headSize = head;
                        headMeasured = true;
                        changed = true;
                    }
                    for (const cell of firstBody?.querySelectorAll(CELL) ??
                        []) {
                        const index = Number(
                            cell.getAttribute("data-col-index"),
                        );
                        if (index < grid.headerColCount) {
                            if (
                                headerWidths[index] === undefined &&
                                !cell.hasAttribute("colspan")
                            ) {
                                const width =
                                    cell.getBoundingClientRect().width;
                                if (width > 0) {
                                    headerWidths = [...headerWidths];
                                    headerWidths[index] = width;
                                    changed = true;
                                }
                            }
                            continue;
                        }
                        const line = grid.cols[index - grid.headerColCount];
                        const id = line && lineId(line);
                        if (id && cols.needs(id)) {
                            changed =
                                cols.measure(
                                    id,
                                    cell.getBoundingClientRect().width,
                                ) || changed;
                        }
                    }
                    if (changed) refresh();
                },
                attach(root) {
                    const element = options.scrollElement?.() ?? root;
                    scroller = element;
                    const host = root.ownerDocument.defaultView;
                    const readSize = () => {
                        const width = element.clientWidth;
                        const height = element.clientHeight;
                        if (width > 0 || height > 0)
                            viewport = { width, height };
                    };
                    readSize();
                    scroll = {
                        top: element.scrollTop,
                        left: inline(element, element.scrollLeft),
                    };
                    const onScroll = () => {
                        scroll = {
                            top: element.scrollTop,
                            left: inline(element, element.scrollLeft),
                        };
                        refresh();
                    };
                    element.addEventListener("scroll", onScroll, {
                        passive: true,
                    });
                    const Observer = host?.ResizeObserver;
                    const observer =
                        Observer &&
                        new Observer(() => {
                            readSize();
                            refresh();
                        });
                    observer?.observe(element);
                    return () => {
                        element.removeEventListener("scroll", onScroll);
                        observer?.disconnect();
                        scroller = undefined;
                    };
                },
            };
        },
    });
}
