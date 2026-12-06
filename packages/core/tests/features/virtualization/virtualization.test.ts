// @vitest-environment jsdom
// The virtualization feature (D10): only the window's row lines and column lines are listed, ARIA
// counts and indexes say where they are, moving the focus past the window scrolls it, sizes are
// measured once per line and reused, a tabular header cut by the window is repeated, continued.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
    type VirtualizationOptions,
    virtualization,
} from "../../../src/features/virtualization/index";
import {
    createPivotTableEngine,
    createPivotTableModel,
    type PivotTableDocumentJson,
} from "../../../src/index";
import { render } from "../../engine/render";

/** 300 row keys by 30 column keys, in 3 blocks of 100 rows. */
const RECORDS = Array.from({ length: 300 }, (_, r) =>
    Array.from({ length: 30 }, (_, c) => ({
        block: Math.floor(r / 100),
        r,
        c,
    })),
).flat();

let reads = 0;
let views: ReturnType<typeof render>[] = [];
beforeEach(() => {
    reads = 0;
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(
        () => {
            reads++;
            return { height: 40, width: 100 } as DOMRect;
        },
    );
});
afterEach(() => {
    for (const view of views) view.destroy();
    views = [];
    vi.restoreAllMocks();
});

function setup(
    json: Partial<PivotTableDocumentJson> = {},
    options: VirtualizationOptions = {},
) {
    const model = createPivotTableModel(
        {
            version: 1,
            rows: ["r"],
            cols: ["c"],
            values: [{ id: "n", aggregator: "count", fields: [] }],
            ...json,
        },
        {
            records: RECORDS,
            features: [
                virtualization({
                    initialViewport: { width: 500, height: 330 },
                    overscan: 2,
                    ...options,
                }),
            ],
        },
    );
    const engine = createPivotTableEngine(model);
    const view = render(engine);
    views.push(view);
    const bodyRows = () =>
        [...view.root.querySelectorAll("tbody > tr")].map((tr) =>
            Number(tr.getAttribute("data-row-index")),
        );
    return { model, engine, view, bodyRows };
}

describe("virtualization()", () => {
    it("lists only the window's rows and columns, with ARIA counts and indexes", () => {
        const { engine, view, bodyRows } = setup(
            {},
            { rowSize: 32, colSize: 96 },
        );
        // 330px less the sticky head (40px measured) of 32px rows: lines 0-9 in view, 2 more past
        // the edge; 500px less the row headers' column (100px) of 96px columns: 0-4, and 2 more
        expect(engine.get("virtual-window")).toEqual({
            rows: {
                start: 0,
                end: 12,
                before: 0,
                after: (301 - 12) * 32,
                total: 301 * 32,
            },
            cols: {
                start: 0,
                end: 7,
                before: 0,
                after: (31 - 7) * 96,
                total: 31 * 96,
            },
        });
        expect(bodyRows()).toEqual(Array.from({ length: 12 }, (_, i) => i + 1));
        const table = view.root.querySelector("table");
        expect(table?.getAttribute("aria-rowcount")).toBe("302");
        expect(table?.getAttribute("aria-colcount")).toBe("32");
        const first = view.root.querySelector("tbody > tr");
        expect(first?.getAttribute("aria-rowindex")).toBe("2");
        expect(
            [...(first?.children ?? [])].map((c) =>
                c.getAttribute("aria-colindex"),
            ),
        ).toEqual(["1", "2", "3", "4", "5", "6", "7", "8"]);
    });

    it("scrolls the window when the focus moves past it, keeping one tab stop", () => {
        const { engine, view, bodyRows } = setup(
            {},
            { rowSize: 32, colSize: 96 },
        );
        view.at(12, 1)?.focus(); // the window's last line
        view.press("ArrowDown");
        expect(view.focused()).toEqual([13, 1]);
        expect(bodyRows()).toContain(13);
        for (let i = 0; i < 7; i++) view.press("ArrowRight");
        expect(view.focused()).toEqual([13, 8]);
        expect(engine.get("virtual-window").cols.start).toBeGreaterThan(0);
        view.press("End", { ctrlKey: true });
        expect(view.focused()).toEqual([301, 31]);
        expect(engine.get("virtual-window").rows.end).toBe(301);
        expect(view.root.querySelectorAll('[tabindex="0"]').length).toBe(1);
    });

    it("moves a page by the rows in view", () => {
        const { view } = setup({}, { rowSize: 32, colSize: 96 });
        view.at(1, 1)?.focus();
        view.press("PageDown");
        // 290px of 32px rows in view: nine rows down
        expect(view.focused()).toEqual([10, 1]);
    });

    it("puts the tab stop in the window while the active stop is out of it", () => {
        const { engine, view } = setup({}, { rowSize: 32, colSize: 96 });
        engine.run("focus", { rowIndex: 200, colIndex: 1 });
        const scroller = view.root;
        Object.defineProperty(scroller, "scrollTop", {
            configurable: true,
            value: 0,
        });
        scroller.dispatchEvent(new Event("scroll"));
        expect(engine.get("active")).toEqual({ rowIndex: 200, colIndex: 1 });
        const stops = view.root.querySelectorAll('[tabindex="0"]');
        expect(stops).toHaveLength(1);
        expect(stops[0]?.getAttribute("data-row-index")).toBe("1");
    });

    it("measures each line once, and reuses a size when the line comes back", () => {
        const { model, engine, view } = setup();
        expect(reads).toBeGreaterThan(0);
        // measured at 40 and 100 instead of the estimates 32 and 96
        expect(engine.get("virtual-window").cols.total).toBeGreaterThan(
            31 * 96,
        );
        const measured = reads;
        view.at(2, 1)?.focus(); // a render, no new line
        expect(reads).toBe(measured);
        const hidden = Array.from({ length: 20 }, (_, i) => i);
        model.run("filter.set", { field: "r", exclude: hidden });
        // the lines new to the window are read once each: those of the window estimated (12 of
        // 32px), of which 10 of 40px stay
        const window = engine.get("virtual-window").rows;
        expect(window.end - window.start).toBe(10);
        expect(reads - measured).toBe(12);
        const filtered = reads;
        model.run("filter.clear", { field: "r" });
        // the first lines come back: their sizes are known
        expect(reads).toBe(filtered);
    });

    it("repeats a tabular row header cut by the window's start, continued", () => {
        const { engine, view } = setup(
            { rows: ["block", "r"], rowLayout: "tabular" },
            { rowSize: 32, colSize: 96 },
        );
        engine.run("focus", { rowIndex: 150, colIndex: 2 });
        const start = engine.get("virtual-window").rows.start;
        expect(start).toBeGreaterThan(101);
        const first = view.root.querySelector("tbody > tr");
        const header = first?.querySelector(
            '[data-pivot-table-part="header-cell"]',
        );
        expect(header?.hasAttribute("data-continued")).toBe(true);
        expect(header?.getAttribute("data-level")).toBe("0");
        expect(header?.getAttribute("aria-colindex")).toBe("1");
    });

    it("keeps the head and the row headers in view by structural style, spacers for the rest", () => {
        const { engine } = setup(
            { rows: ["block", "r"], rowLayout: "tabular" },
            { rowSize: 32, colSize: 96 },
        );
        expect(engine.get("style-by", { part: "head" })).toEqual({
            position: "sticky",
            insetBlockStart: "0px",
        });
        expect(engine.get("style-by", { part: "corner" })).toEqual({
            position: "sticky",
            insetInlineStart: "0px",
        });
        const r = engine.adapter.model
            .get("row-headers")
            .findIndex((h) => h.level === 1);
        expect(
            engine.get("style-by", {
                part: "header-cell",
                axis: "rows",
                index: r,
            }),
        ).toEqual({
            position: "sticky",
            insetInlineStart: "100px",
        });
        expect(
            engine.get("style-by", {
                part: "spacer",
                axis: "rows",
                side: "after",
            }),
        ).toEqual({
            blockSize: `${engine.get("virtual-window").rows.after}px`,
        });
        // a column spacer is a cell of an auto-layout table: its minimum holds the size
        const after = `${engine.get("virtual-window").cols.after}px`;
        expect(after).not.toBe("0px");
        expect(
            engine.get("style-by", {
                part: "spacer",
                axis: "cols",
                side: "after",
            }),
        ).toEqual({ inlineSize: after, minInlineSize: after });
    });

    it("follows a right-to-left scroll: the scroller's scrollLeft is negative there", () => {
        const { engine, view } = setup({}, { rowSize: 32, colSize: 96 });
        const scroller = view.root;
        scroller.setAttribute("dir", "rtl");
        let scrollLeft = -960; // ten columns towards the inline end
        Object.defineProperty(scroller, "scrollLeft", {
            configurable: true,
            get: () => scrollLeft,
            set: (value: number) => {
                scrollLeft = value;
            },
        });
        scroller.dispatchEvent(new Event("scroll"));
        const cols = engine.get("virtual-window").cols;
        expect(cols.start).toBe(8); // ten columns out of view, two of overscan
        expect(cols.end).toBeGreaterThan(10);
        // the focus moved past the window: the scroll goes further towards the inline end
        view.at(1, cols.start + 1)?.focus();
        view.press("End");
        expect(view.focused()).toEqual([1, 31]);
        expect(scrollLeft).toBeLessThan(-960);
        expect(engine.get("virtual-window").cols.end).toBe(31);
    });

    it("keeps the window's identity while nothing it depends on changed", () => {
        const { engine } = setup({}, { rowSize: 32, colSize: 96 });
        expect(engine.get("virtual-window")).toBe(engine.get("virtual-window"));
    });

    it("never reads the whole computed table", () => {
        const folder = join(
            import.meta.dirname,
            "../../../src/features/virtualization",
        );
        for (const file of ["virtualization.ts", "axis-sizes.ts"]) {
            expect(readFileSync(join(folder, file), "utf8")).not.toMatch(
                /get\(\s*"table"/,
            );
        }
    });
});
