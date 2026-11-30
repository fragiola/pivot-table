// Render-count gates (Epic #9's, packages/react's in Vue, the slots a template's: stable): a cell
// renders again only when its own value or attributes change. Collapsing a group renders no cell
// outside it again (the cells it moves update their position, never their content); changing one
// filter value renders only the cells whose value changed; a drag's frame renders only the drop
// indicator, and a pointer move that keeps the place only the drag preview; a focus move only the
// two stops; a new page-size nothing; `usePivotTableState` only
// when its selection changes.
import { fireEvent } from "@testing-library/dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { dragAndDrop } from "../src/drag-and-drop";
import { createPivotTableRef, usePivotTableState } from "../src/index";
import { App, AREAS, at, modelOf, mountApp, parts, view } from "./pivot-table";
import { COUNTER, countRenders, flush } from "./render-counter";

const mixins = [COUNTER];

/** The text of every value cell, by its grid position. */
const cellTexts = () =>
    new Map(
        parts("cell").map((cell) => [
            `${cell.dataset.rowIndex}:${cell.dataset.colIndex}`,
            cell.textContent,
        ]),
    );

describe("collapsing a group", () => {
    it("renders no cell outside it again: the cells it moved update their place, not their content", async () => {
        const model = modelOf();
        await mountApp({ model }, { mixins });
        // Dockside's rows are 1-3; below them 9 row lines of 3 cells each move up by 2
        const below = parts("cell").filter(
            (cell) => Number(cell.dataset.rowIndex) > 3,
        ).length;
        const { byName } = await countRenders(() => {
            model.run("group.toggle", { axis: "rows", key: ["Dockside"] });
        });
        expect(parts("row")).toHaveLength(1 + 10);
        // no cell's content (the app's formatting) renders again, inside or outside the group
        expect(byName.CellText).toBeUndefined();
        // only the moved cells render, for their new `data-row-index`
        expect(byName.PivotTableCell).toBe(below);
        // the group's own header shows the new state; the headers above and below it none
        expect(byName.HeaderText).toBe(1);
    });

    it("renders no cell at all when nothing outside it moves", async () => {
        const model = modelOf({ totals: { rows: false } });
        await mountApp({ model }, { mixins });
        const { byName } = await countRenders(() => {
            model.run("group.toggle", { axis: "rows", key: ["Millbrook"] });
        });
        expect(byName.PivotTableCell).toBeUndefined();
        expect(byName.CellText).toBeUndefined();
        // the rows above it, their headers and their cells: none
        expect(byName.PivotTableRow).toBe(1);
        expect(byName.PivotTableHeaderCell).toBe(1);
    });
});

describe("changing one filter value", () => {
    it("renders only the cells whose value changed", async () => {
        const model = modelOf({ cols: ["year"] });
        await mountApp({ model }, { mixins });
        const before = cellTexts();
        const { byName } = await countRenders(() => {
            model.run("filter.toggle-value", {
                field: "format",
                value: "ebook",
            });
        });
        const after = cellTexts();
        const changed = [...after].filter(
            ([position, text]) => before.get(position) !== text,
        ).length;
        // a group whose every record is an ebook would leave the table: none here
        expect(after.size).toBe(before.size);
        expect(changed).toBeGreaterThan(0);
        expect(changed).toBeLessThan(after.size);
        expect(byName.PivotTableCell).toBe(changed);
        expect(byName.CellText).toBe(changed);
        // no row and no header renders: the lines are the same
        expect(byName.PivotTableRow).toBeUndefined();
        expect(byName.PivotTableHeaderCell).toBeUndefined();
    });
});

describe("a focus move", () => {
    it("renders the stop it leaves and the one it takes", async () => {
        const model = modelOf();
        await mountApp({ model }, { mixins });
        at(1, 1)?.focus();
        await flush();
        const { byName } = await countRenders(() => {
            fireEvent.keyDown(at(1, 1) as HTMLElement, { key: "ArrowRight" });
        });
        expect(document.activeElement).toBe(at(1, 2));
        // the two cells, and their content (its state says which is the tab stop)
        expect(byName).toEqual({ PivotTableCell: 2, CellText: 2 });
    });
});

describe("a drag frame", () => {
    let frames: FrameRequestCallback[] = [];
    beforeEach(() => {
        frames = [];
        // a layout for jsdom: each area a strip 100px high, its items 50px wide, 60px apart
        vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(
            function layout(this: Element) {
                const area = this.closest('[data-pivot-table-part="area"]');
                const top =
                    AREAS.indexOf(area?.getAttribute("data-area") as never) *
                    100;
                if (this === area || !area) {
                    return {
                        top,
                        bottom: top + 100,
                        left: 0,
                        right: 600,
                    } as DOMRect;
                }
                const j = [...area.children].indexOf(this);
                return {
                    top: top + 10,
                    bottom: top + 40,
                    left: 10 + j * 60,
                    right: 60 + j * 60,
                } as DOMRect;
            },
        );
        vi.spyOn(window, "requestAnimationFrame").mockImplementation((cb) => {
            frames.push(cb);
            return frames.length;
        });
        vi.spyOn(window, "cancelAnimationFrame").mockImplementation(() => {});
    });
    afterEach(() => {
        vi.restoreAllMocks();
    });
    const runFrames = () => {
        const now = frames;
        frames = [];
        for (const cb of now) cb(0);
    };
    const pointer = (type: string, target: Element, x: number, y: number) =>
        target.dispatchEvent(
            new PointerEvent(type, {
                bubbles: true,
                clientX: x,
                clientY: y,
                pointerId: 1,
                isPrimary: true,
                button: 0,
            }),
        );

    it("renders only the drop indicator", async () => {
        const model = modelOf({}, { features: [dragAndDrop()] });
        await mountApp(
            { model },
            {
                mixins,
                component: view(
                    "Indicated",
                    `<App :model="model"><DropIndicator area="rows" /></App>`,
                    { props: ["model"], components: { App } },
                ),
            },
        );
        const root = parts("root")[0] as HTMLElement;
        const field = document.querySelector(
            '[data-field="format"]',
        ) as Element;
        // format (unused) over the rows, before branch (10-60), then between branch and genre
        pointer("pointerdown", field, 20, 20);
        pointer("pointermove", root, 25, 120);
        pointer("pointermove", root, 20, 120);
        runFrames();
        await flush();
        expect(parts("drop-indicator")[0]?.dataset.index).toBe("0");
        pointer("pointermove", root, 66, 120);
        const { byName } = await countRenders(runFrames);
        expect(parts("drop-indicator")[0]?.dataset.index).toBe("1");
        expect(byName).toEqual({ PivotTableDropIndicator: 1 });
        pointer("pointerup", root, 66, 120);
        await flush();
        expect(model.get("pivot-table-json").rows).toEqual([
            "branch",
            "format",
            "genre",
        ]);
    });
});

describe("a pointer move", () => {
    let frames: FrameRequestCallback[] = [];
    beforeEach(() => {
        frames = [];
        vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(
            function layout(this: Element) {
                const area = this.closest('[data-pivot-table-part="area"]');
                const top =
                    AREAS.indexOf(area?.getAttribute("data-area") as never) *
                    100;
                if (this === area || !area) {
                    return {
                        top,
                        bottom: top + 100,
                        left: 0,
                        right: 600,
                    } as DOMRect;
                }
                const j = [...area.children].indexOf(this);
                return {
                    top: top + 10,
                    bottom: top + 40,
                    left: 10 + j * 60,
                    right: 60 + j * 60,
                } as DOMRect;
            },
        );
        vi.spyOn(window, "requestAnimationFrame").mockImplementation((cb) => {
            frames.push(cb);
            return frames.length;
        });
        vi.spyOn(window, "cancelAnimationFrame").mockImplementation(() => {});
    });
    afterEach(() => {
        vi.restoreAllMocks();
    });
    const move = (target: Element, type: string, x: number, y: number) => {
        target.dispatchEvent(
            new PointerEvent(type, {
                bubbles: true,
                clientX: x,
                clientY: y,
                pointerId: 1,
                isPrimary: true,
                button: 0,
            }),
        );
        const now = frames;
        frames = [];
        for (const cb of now) cb(0);
    };

    it("renders only the drag preview when the place stays", async () => {
        const model = modelOf({}, { features: [dragAndDrop()] });
        await mountApp(
            { model },
            {
                mixins,
                component: view(
                    "Previewed",
                    `<App :model="model"><DropIndicator area="rows" /><DragPreview><PreviewChip /></DragPreview></App>`,
                    {
                        props: ["model"],
                        components: {
                            App,
                            PreviewChip: view(
                                "PreviewChip",
                                "<span>chip</span>",
                            ),
                        },
                    },
                ),
            },
        );
        const root = parts("root")[0] as HTMLElement;
        const field = document.querySelector(
            '[data-field="format"]',
        ) as Element;
        move(field, "pointerdown", 20, 20);
        move(root, "pointermove", 25, 120);
        move(root, "pointermove", 66, 120);
        await flush();
        const preview = parts("drag-preview")[0] as HTMLElement;
        const before = preview.style.transform;
        // between branch and genre still: the place is the same
        const { byName } = await countRenders(() =>
            move(root, "pointermove", 68, 125),
        );
        expect(preview.style.transform).not.toBe(before);
        expect(byName).toEqual({ PivotTableDragPreview: 1 });
        move(root, "pointerup", 68, 125);
        await flush();
    });
});

describe("a new page-size", () => {
    it("is applied to the same engine: no part renders again, PageDown moves by it", async () => {
        const model = modelOf();
        const ref = createPivotTableRef();
        const wrapper = await mountApp(
            { model, pageSize: 2, pivotTableRef: ref },
            { mixins },
        );
        const engine = ref.current?.engine;
        at(1, 1)?.focus();
        fireEvent.keyDown(at(1, 1) as HTMLElement, { key: "PageDown" });
        await flush();
        expect(document.activeElement).toBe(at(3, 1));
        const { byName } = await countRenders(async () => {
            await wrapper.setProps({ pageSize: 5 } as never);
        });
        expect(ref.current?.engine).toBe(engine);
        for (const part of [
            "PivotTableCell",
            "CellText",
            "PivotTableHeaderCell",
            "PivotTableRow",
            "PivotTableField",
        ]) {
            expect(byName[part]).toBeUndefined();
        }
        fireEvent.keyDown(at(3, 1) as HTMLElement, { key: "PageDown" });
        await flush();
        expect(document.activeElement).toBe(at(8, 1));
    });
});

describe("usePivotTableState", () => {
    /** The document's rows, selected with `usePivotTableState`. */
    const RowFields = view(
        "RowFields",
        `<output>{{ rows.join(",") }}</output>`,
        {
            setup: () => ({
                rows: usePivotTableState(
                    (model) => model.get("pivot-table-json").rows,
                ),
            }),
        },
    );

    it("updates a component when its selection changes, and not otherwise", async () => {
        const model = modelOf();
        await mountApp(
            { model },
            {
                mixins,
                component: view(
                    "Selected",
                    `<App :model="model"><RowFields /></App>`,
                    { props: ["model"], components: { App, RowFields } },
                ),
            },
        );
        const output = document.querySelector("output") as HTMLElement;
        expect(output.textContent).toBe("branch,genre");
        const outside = await countRenders(() => {
            model.run("totals.set", { rows: false });
            model.run("group.toggle", { axis: "rows", key: ["Dockside"] });
        });
        expect(outside.byName.RowFields).toBeUndefined();
        const inside = await countRenders(() => {
            model.run("field.move", {
                field: "format",
                to: { area: "rows", index: 2 },
            });
        });
        expect(inside.byName.RowFields).toBe(1);
        expect(output.textContent).toBe("branch,genre,format");
    });

    it("keeps an equal selection with isEqual, and reads a model given outside a root", async () => {
        const model = modelOf();
        const Count = view("Count", `<span>{{ rows.length }}</span>`, {
            setup: () => ({
                rows: usePivotTableState(
                    (m) => [...m.get("pivot-table-json").rows],
                    { model, isEqual: (a, b) => a.join() === b.join() },
                ),
            }),
        });
        const wrapper = await mountApp({}, { mixins, component: Count });
        const same = await countRenders(() => {
            model.run("totals.set", { rows: false });
        });
        expect(same.byName.Count).toBeUndefined();
        const moved = await countRenders(() => {
            model.run("field.move", { field: "genre", to: { area: "unused" } });
        });
        expect(moved.byName.Count).toBe(1);
        expect(wrapper.text()).toBe("1");
        wrapper.unmount();
    });
});
