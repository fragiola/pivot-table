// Render-count gates (Epic #9): a cell renders again only when its own value or attributes change.
// Collapsing a group renders no cell outside it again (the cells it moves update their position,
// never their content); changing one filter value renders only the cells whose value changed; a
// drag's frame renders only the drop indicator, and a pointer move that keeps the place only the
// drag preview; a focus move only the two stops; a new pageSize
// nothing; `usePivotTableState` only when its selection changes. The children
// functions are stable (module functions), as the docs recommend.
import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DragPreview, DropIndicator, dragAndDrop } from "../src/drag-and-drop";
import {
    createPivotTableRef,
    type PivotTableModel,
    usePivotTableState,
} from "../src/index";
import { App, at, modelOf, parts } from "./pivot-table";
import { countRenders, type RenderCount } from "./render-counter";

/** What rendered, but the root's flush (it renders nothing, once per change). */
const rendered = (count: RenderCount) => {
    const { Flush: _, ...rest } = count.byName;
    return rest;
};

/** The text of every value cell, by its grid position. */
const cellTexts = () =>
    new Map(
        parts("cell").map((cell) => [
            `${cell.dataset.rowIndex}:${cell.dataset.colIndex}`,
            cell.textContent,
        ]),
    );

describe("collapsing a group", () => {
    it("renders no cell outside it again: the cells it moved update their place, not their content", () => {
        const model = modelOf();
        render(<App model={model} />);
        // Dockside's rows are 1-3; below them 9 row lines of 3 cells each move up by 2
        const below = parts("cell").filter(
            (cell) => Number(cell.dataset.rowIndex) > 3,
        ).length;
        const count = countRenders(() => {
            act(() => {
                model.run("group.toggle", { axis: "rows", key: ["Dockside"] });
            });
        });
        expect(parts("row")).toHaveLength(1 + 10);
        const byName = rendered(count);
        // no cell's content (the app's formatting) runs again, inside or outside the group
        expect(byName.CellText).toBeUndefined();
        // only the moved cells render, for their new `data-row-index`
        expect(byName.Cell).toBe(below);
        // the group's own row and header show the new state; the rows above it none
        expect(byName.HeaderText).toBe(1);
    });

    it("renders no cell at all when nothing outside it moves", () => {
        const model = modelOf({ totals: { rows: false } });
        render(<App model={model} />);
        const count = countRenders(() => {
            act(() => {
                model.run("group.toggle", { axis: "rows", key: ["Millbrook"] });
            });
        });
        const byName = rendered(count);
        expect(byName.Cell).toBeUndefined();
        expect(byName.CellText).toBeUndefined();
        // the rows above it, their headers and their cells: none
        expect(byName.Row).toBe(1);
        expect(byName.HeaderCell).toBe(1);
    });
});

describe("changing one filter value", () => {
    it("renders only the cells whose value changed", () => {
        const model = modelOf({ cols: ["year"] });
        render(<App model={model} />);
        const before = cellTexts();
        const count = countRenders(() => {
            act(() => {
                model.run("filter.toggle-value", {
                    field: "format",
                    value: "ebook",
                });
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
        const byName = rendered(count);
        expect(byName.Cell).toBe(changed);
        expect(byName.CellText).toBe(changed);
        // no row and no header renders: the lines are the same
        expect(byName.Row).toBeUndefined();
        expect(byName.HeaderCell).toBeUndefined();
    });
});

describe("a focus move", () => {
    it("renders the stop it leaves and the one it takes", () => {
        const model = modelOf();
        render(<App model={model} />);
        act(() => at(1, 1)?.focus());
        const count = countRenders(() => {
            fireEvent.keyDown(at(1, 1) as HTMLElement, { key: "ArrowRight" });
        });
        expect(document.activeElement).toBe(at(1, 2));
        // the two cells, and their content (its state says which is the tab stop)
        expect(rendered(count)).toEqual({ Cell: 2, MemoCall: 2, CellText: 2 });
    });
});

describe("a drag frame", () => {
    let frames: FrameRequestCallback[] = [];
    beforeEach(() => {
        frames = [];
        // a layout for jsdom: each area a strip 100px high, its items 50px wide, 60px apart
        vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(
            function layout(this: Element) {
                const areas = ["unused", "rows", "cols", "values"];
                const area = this.closest('[data-pivot-table-part="area"]');
                const top =
                    areas.indexOf(area?.getAttribute("data-area") ?? "") * 100;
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
    const runFrames = () =>
        act(() => {
            const now = frames;
            frames = [];
            for (const cb of now) cb(0);
        });
    const pointer = (type: string, target: Element, x: number, y: number) =>
        act(() => {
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
        });

    it("renders only the drop indicator", () => {
        const model = modelOf({}, { features: [dragAndDrop()] });
        render(
            <App model={model}>
                <DropIndicator area="rows" />
            </App>,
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
        expect(parts("drop-indicator")[0]?.dataset.index).toBe("0");
        pointer("pointermove", root, 66, 120);
        const count = countRenders(runFrames);
        expect(parts("drop-indicator")[0]?.dataset.index).toBe("1");
        expect(rendered(count)).toEqual({
            DropIndicator: 1,
            DropIndicatorElement: 1,
        });
        pointer("pointerup", root, 66, 120);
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
                const areas = ["unused", "rows", "cols", "values"];
                const area = this.closest('[data-pivot-table-part="area"]');
                const top =
                    areas.indexOf(area?.getAttribute("data-area") ?? "") * 100;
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
    const move = (target: Element, type: string, x: number, y: number) =>
        act(() => {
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
        });

    it("renders only the drag preview when the place stays", () => {
        const model = modelOf({}, { features: [dragAndDrop()] });
        render(
            <App model={model}>
                <DropIndicator area="rows" />
                <DragPreview>
                    <PreviewChip />
                </DragPreview>
            </App>,
        );
        const root = parts("root")[0] as HTMLElement;
        const field = document.querySelector(
            '[data-field="format"]',
        ) as Element;
        move(field, "pointerdown", 20, 20);
        move(root, "pointermove", 25, 120);
        move(root, "pointermove", 66, 120);
        const preview = parts("drag-preview")[0] as HTMLElement;
        const before = preview.style.transform;
        // between branch and genre still: the place is the same
        const count = countRenders(() => move(root, "pointermove", 68, 125));
        expect(preview.style.transform).not.toBe(before);
        expect(count.byName).toEqual({ DragPreviewElement: 1 });
        move(root, "pointerup", 68, 125);
    });
});

/** The app's content of the drag preview, counted by the render counter. */
function PreviewChip() {
    return <span>chip</span>;
}

describe("a new pageSize", () => {
    it("is applied to the same engine: no part renders again, PageDown moves by it", () => {
        const model = modelOf();
        const ref = createPivotTableRef();
        const { rerender } = render(
            <App model={model} pageSize={2} pivotTableRef={ref} />,
        );
        const engine = ref.current?.engine;
        act(() => at(1, 1)?.focus());
        fireEvent.keyDown(at(1, 1) as HTMLElement, { key: "PageDown" });
        expect(document.activeElement).toBe(at(3, 1));
        const count = countRenders(() => {
            rerender(<App model={model} pageSize={5} pivotTableRef={ref} />);
        });
        expect(ref.current?.engine).toBe(engine);
        const byName = rendered(count);
        for (const part of ["Cell", "CellText", "HeaderCell", "Row", "Field"]) {
            expect(byName[part]).toBeUndefined();
        }
        fireEvent.keyDown(at(3, 1) as HTMLElement, { key: "PageDown" });
        expect(document.activeElement).toBe(at(8, 1));
    });
});

/** Counts its renders and shows the rows of the document, selected with `usePivotTableState`. */
function RowFields(props: { renders: { count: number } }) {
    props.renders.count++;
    const rows = usePivotTableState(
        (model) => model.get("pivot-table-json").rows,
    );
    return <output>{rows.join(",")}</output>;
}

/** Counts its renders and shows how many rows a model given outside a root has, by their names. */
function RowCount(props: {
    model: PivotTableModel;
    renders: { count: number };
}) {
    props.renders.count++;
    const rows = usePivotTableState(
        (m) => [...m.get("pivot-table-json").rows],
        { model: props.model, isEqual: (a, b) => a.join() === b.join() },
    );
    return <span data-testid="count">{rows.length}</span>;
}

describe("usePivotTableState", () => {
    it("re-renders a component when its selection changes, and not otherwise", () => {
        const model = modelOf();
        const renders = { count: 0 };
        render(
            <App model={model}>
                <RowFields renders={renders} />
            </App>,
        );
        const output = document.querySelector("output") as HTMLElement;
        expect(output.textContent).toBe("branch,genre");
        const first = renders.count;
        // a change outside the selection: the rows array keeps its identity
        act(() => {
            model.run("totals.set", { rows: false });
            model.run("group.toggle", { axis: "rows", key: ["Dockside"] });
        });
        expect(renders.count).toBe(first);
        act(() => {
            model.run("field.move", {
                field: "format",
                to: { area: "rows", index: 2 },
            });
        });
        expect(renders.count).toBe(first + 1);
        expect(output.textContent).toBe("branch,genre,format");
    });

    it("keeps an equal selection with isEqual, and reads a model given outside a root", () => {
        const model = modelOf();
        const renders = { count: 0 };
        render(<RowCount model={model} renders={renders} />);
        act(() => {
            model.run("totals.set", { rows: false });
        });
        expect(renders.count).toBe(1);
        act(() => {
            model.run("field.move", { field: "genre", to: { area: "unused" } });
        });
        expect(renders.count).toBe(2);
        expect(screen.getByTestId("count").textContent).toBe("1");
    });

    it("throws outside a root without a model", () => {
        const spy = vi.spyOn(console, "error").mockImplementation(() => {});
        expect(() => render(<RowFields renders={{ count: 0 }} />)).toThrow(
            /usePivotTableState must be used inside PivotTable.Root/,
        );
        spy.mockRestore();
    });
});
