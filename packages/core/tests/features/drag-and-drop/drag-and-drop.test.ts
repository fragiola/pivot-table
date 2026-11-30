// @vitest-environment jsdom
// The drag-and-drop feature (D10): a field moved between the areas and within one by pointer (rects
// measured once at the start, the place worked out once a frame, `model.can` vetoes hiding it,
// Escape and a lost capture cancelling) and by keyboard (every allowed place, in the areas' order,
// the inline arrows mirrored in RTL); and the presentation (D14): the drop indicator's line and the
// drag preview's transform, structural style from the rects measured at the start.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { dropLine } from "../../../src/features/drag-and-drop/drop-line";
import { dragAndDrop } from "../../../src/features/drag-and-drop/index";
import {
    type Announcement,
    createPivotTableEngine,
    type PivotTableDocumentJson,
    veto,
} from "../../../src/index";
import { render } from "../../engine/render";
import { modelOf } from "../../fixture";

const AREAS = ["unused", "rows", "cols", "values"];

/**
 * A layout for jsdom, which has none: each area a strip 100px high, one under the other, its items
 * 50px wide in a row, 60px apart (from the right side when `mirrored`: an RTL page). Every read is
 * counted.
 */
let reads = 0;
let mirrored = false;
function layout(this: Element): DOMRect {
    reads++;
    const area = this.closest('[data-pivot-table-part="area"]');
    const a = AREAS.indexOf(area?.getAttribute("data-area") ?? "");
    const top = a * 100;
    if (this === area || !area) {
        return { top, bottom: top + 100, left: 0, right: 600 } as DOMRect;
    }
    const j = [...area.children].indexOf(this);
    return {
        top: top + 10,
        bottom: top + 40,
        left: mirrored ? 540 - j * 60 : 10 + j * 60,
        right: mirrored ? 590 - j * 60 : 60 + j * 60,
    } as DOMRect;
}

let frames: FrameRequestCallback[] = [];
let views: ReturnType<typeof render>[] = [];
beforeEach(() => {
    reads = 0;
    mirrored = false;
    frames = [];
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(
        layout,
    );
    vi.spyOn(window, "requestAnimationFrame").mockImplementation((cb) => {
        frames.push(cb);
        return frames.length;
    });
    vi.spyOn(window, "cancelAnimationFrame").mockImplementation(() => {});
});
afterEach(() => {
    for (const view of views) view.destroy();
    views = [];
    vi.restoreAllMocks();
});

const runFrames = () => {
    const now = frames;
    frames = [];
    for (const cb of now) cb(0);
};

function setup(json: Partial<PivotTableDocumentJson> = {}) {
    const model = modelOf(
        {
            rows: ["orchard", "fruit"],
            cols: ["season"],
            values: [{ id: "s", aggregator: "sum", fields: ["crates"] }],
            ...json,
        },
        { features: [dragAndDrop()] },
    );
    const engine = createPivotTableEngine(model);
    const view = render(engine);
    views.push(view);
    const heard: Announcement[] = [];
    engine.subscribe((a) => heard.push(a));
    const field = (name: string) =>
        view.root.querySelector<HTMLElement>(`[data-field="${name}"]`);
    const pointer = (
        type: string,
        target: Element,
        x: number,
        y: number,
        init: PointerEventInit = {},
    ) =>
        target.dispatchEvent(
            new PointerEvent(type, {
                bubbles: true,
                clientX: x,
                clientY: y,
                pointerId: 1,
                isPrimary: true,
                button: 0,
                ...init,
            }),
        );
    return { model, engine, view, heard, field, pointer };
}

describe("dragAndDrop() by pointer", () => {
    it("moves a field between areas and within one, one commit at the drop", () => {
        const { model, engine, view, heard, field, pointer } = setup();
        const commits: string[] = [];
        model.subscribe((e) => commits.push(e.command));
        // grade (unused) onto the rows, between orchard (10-60) and fruit (70-120)
        pointer("pointerdown", field("grade") as Element, 20, 20);
        pointer("pointermove", view.root, 25, 120);
        pointer("pointermove", view.root, 66, 120);
        runFrames();
        expect(engine.get("drag")).toEqual({
            field: "grade",
            from: "unused",
            keyboard: false,
            to: { area: "rows", index: 1 },
        });
        expect(
            view.root
                .querySelector(
                    '[data-area="rows"][data-pivot-table-part="area"]',
                )
                ?.hasAttribute("data-drop-target"),
        ).toBe(true);
        expect(field("grade")?.hasAttribute("data-dragging")).toBe(true);
        expect(view.root.hasAttribute("data-dragging")).toBe(true);
        pointer("pointerup", view.root, 66, 120);
        expect(model.get("pivot-table-json").rows).toEqual([
            "orchard",
            "grade",
            "fruit",
        ]);
        expect(commits).toEqual(["field.move"]);
        expect(engine.get("drag")).toBe(null);
        expect(heard.map((a) => a.kind)).toEqual([
            "grab",
            "drag-over",
            "field.move",
            "drop",
        ]);
        // within the rows: orchard after fruit
        pointer("pointerdown", field("orchard") as Element, 20, 120);
        pointer("pointermove", view.root, 400, 120);
        pointer("pointerup", view.root, 400, 120);
        expect(model.get("pivot-table-json").rows).toEqual([
            "grade",
            "fruit",
            "orchard",
        ]);
    });

    it("adds a value for a field dropped on the values: sum for a number, else count", () => {
        const { model, field, pointer, view } = setup();
        pointer("pointerdown", field("pickers") as Element, 70, 20);
        pointer("pointermove", view.root, 400, 320);
        pointer("pointerup", view.root, 400, 320);
        const values = model.get("pivot-table-json").values;
        expect(values.at(-1)).toMatchObject({
            aggregator: "sum",
            fields: ["pickers"],
        });
        pointer("pointerdown", field("grade") as Element, 20, 20);
        pointer("pointermove", view.root, 5, 320);
        pointer("pointerup", view.root, 5, 320);
        expect(model.get("pivot-table-json").values[0]).toMatchObject({
            aggregator: "count",
            fields: [],
        });
    });

    it("hides the place a middleware vetoes, and drops nothing there", () => {
        const { model, engine, field, pointer, view } = setup();
        model.use((ctx, next) =>
            ctx.command === "field.move" && ctx.payload.to.area === "cols"
                ? veto("no columns")
                : next(),
        );
        pointer("pointerdown", field("grade") as Element, 20, 20);
        pointer("pointermove", view.root, 300, 220);
        runFrames();
        expect(engine.get("drag")?.to).toBe(null);
        expect(
            view.root
                .querySelector(
                    '[data-area="cols"][data-pivot-table-part="area"]',
                )
                ?.hasAttribute("data-drop-target"),
        ).toBe(false);
        pointer("pointerup", view.root, 300, 220);
        expect(model.get("pivot-table-json").cols).toEqual(["season"]);
    });

    it("cancels on Escape, on a lost capture and on a pointer cancel", () => {
        const { model, engine, heard, field, pointer, view } = setup();
        const before = model.get("pivot-table-json");
        for (const cancel of [
            () =>
                view.root.dispatchEvent(
                    new KeyboardEvent("keydown", {
                        key: "Escape",
                        bubbles: true,
                    }),
                ),
            () => view.root.dispatchEvent(new Event("lostpointercapture")),
            () => view.root.dispatchEvent(new Event("pointercancel")),
        ]) {
            pointer("pointerdown", field("grade") as Element, 20, 20);
            pointer("pointermove", view.root, 66, 120);
            runFrames();
            expect(engine.get("drag")?.to).toEqual({ area: "rows", index: 1 });
            cancel();
            expect(engine.get("drag")).toBe(null);
            pointer("pointerup", view.root, 66, 120);
        }
        expect(model.get("pivot-table-json")).toBe(before);
        expect(heard.filter((a) => a.kind === "cancel")).toHaveLength(3);
    });

    it("reads no layout after the drag started, whatever the moves and frames", () => {
        const { field, pointer, view } = setup();
        pointer("pointerdown", field("grade") as Element, 20, 20);
        pointer("pointermove", view.root, 66, 120);
        const atStart = reads;
        expect(atStart).toBeGreaterThan(0);
        for (let i = 0; i < 30; i++) {
            pointer("pointermove", view.root, 66 + i * 10, 120 + (i % 3) * 100);
            runFrames();
        }
        expect(reads).toBe(atStart);
        pointer("pointerup", view.root, 66, 120);
    });

    it("leaves a short press alone: no drag under the threshold", () => {
        const { engine, field, pointer, view } = setup();
        pointer("pointerdown", field("grade") as Element, 20, 20);
        pointer("pointermove", view.root, 21, 21);
        expect(engine.get("drag")).toBe(null);
        expect(reads).toBe(0);
        pointer("pointerup", view.root, 21, 21);
    });
});

describe("dragAndDrop() by keyboard", () => {
    it("grabs with Space, goes through every allowed place, drops with Enter", () => {
        const { model, engine, view, heard, field } = setup();
        model.use((ctx, next) =>
            ctx.command === "field.move" &&
            ctx.payload.to.area === "rows" &&
            ctx.payload.to.index === 1
                ? veto("not there")
                : next(),
        );
        expect(field("grade")?.getAttribute("tabindex")).toBe("0");
        field("grade")?.focus();
        expect(view.press(" ").defaultPrevented).toBe(true);
        const places = [];
        for (let i = 0; i < 9; i++) {
            places.push(engine.get("drag")?.to);
            view.press("ArrowDown");
        }
        expect(places).toEqual([
            { area: "unused", index: 0 },
            { area: "rows", index: 0 },
            // rows 1 vetoed: skipped
            { area: "rows", index: 2 },
            { area: "cols", index: 0 },
            { area: "cols", index: 1 },
            { area: "values", index: 0 },
            { area: "values", index: 1 },
            { area: "values", index: 1 },
            { area: "values", index: 1 },
        ]);
        view.press("ArrowUp");
        view.press("ArrowUp");
        view.press("ArrowUp");
        expect(engine.get("drag")?.to).toEqual({ area: "cols", index: 0 });
        view.press("Enter");
        expect(model.get("pivot-table-json").cols).toEqual(["grade", "season"]);
        expect(view.root.ownerDocument.activeElement).toBe(field("grade"));
        expect(heard.at(-1)).toEqual({
            kind: "drop",
            field: "grade",
            to: { area: "cols", index: 0 },
        });
    });

    it("cancels with Escape, and with Tab, which leaves", () => {
        const { model, engine, view, field } = setup();
        const before = model.get("pivot-table-json");
        field("fruit")?.focus();
        view.press(" ");
        view.press("ArrowDown");
        expect(view.press("Escape").defaultPrevented).toBe(true);
        expect(engine.get("drag")).toBe(null);
        field("fruit")?.focus();
        view.press(" ");
        view.press("ArrowDown");
        expect(view.press("Tab").defaultPrevented).toBe(false);
        expect(engine.get("drag")).toBe(null);
        expect(model.get("pivot-table-json")).toBe(before);
    });

    it("runs grab, drop and cancel-drag as engine actions", () => {
        const { model, engine } = setup();
        expect(engine.can("drop")).toBe(false);
        expect(engine.can("grab", { field: "nope" })).toBe(false);
        expect(engine.run("grab", { field: "fruit" }).ok).toBe(true);
        expect(engine.can("grab", { field: "grade" })).toBe(false);
        expect(engine.run("cancel-drag").ok).toBe(true);
        engine.run("grab", { field: "fruit" });
        expect(engine.run("drop").ok).toBe(true);
        expect(model.get("pivot-table-json").rows).toEqual([
            "orchard",
            "fruit",
        ]);
    });

    it("keeps the browser's touch panning off the fields (structural style)", () => {
        const { engine } = setup();
        expect(
            engine.get("style-by", { part: "field", field: "fruit" }),
        ).toEqual({ touchAction: "none" });
    });
});

describe("dragAndDrop() by keyboard in RTL", () => {
    it("goes on with ArrowLeft and back with ArrowRight; ArrowUp and ArrowDown as in LTR", () => {
        const { engine, view, field } = setup();
        view.root.style.direction = "rtl";
        field("grade")?.focus();
        view.press(" ");
        expect(engine.get("drag")?.to).toEqual({ area: "unused", index: 0 });
        view.press("ArrowLeft");
        expect(engine.get("drag")?.to).toEqual({ area: "rows", index: 0 });
        view.press("ArrowLeft");
        expect(engine.get("drag")?.to).toEqual({ area: "rows", index: 1 });
        view.press("ArrowRight");
        expect(engine.get("drag")?.to).toEqual({ area: "rows", index: 0 });
        view.press("ArrowDown");
        expect(engine.get("drag")?.to).toEqual({ area: "rows", index: 1 });
        view.press("ArrowUp");
        expect(engine.get("drag")?.to).toEqual({ area: "rows", index: 0 });
        view.press("Escape");
    });

    it("reads the direction once, at the grab", () => {
        const { engine, view, field } = setup();
        field("grade")?.focus();
        view.press(" ");
        // the page turning RTL mid-drag changes nothing until the next grab
        view.root.style.direction = "rtl";
        view.press("ArrowRight");
        expect(engine.get("drag")?.to).toEqual({ area: "rows", index: 0 });
        view.press("Escape");
    });
});

describe("the drop indicator's line (style-by drop-indicator)", () => {
    /** Drags grade (unused) to a point and returns the rows', the columns' and its attributes. */
    function dragTo(
        x: number,
        y: number,
        json: Partial<PivotTableDocumentJson> = {},
    ) {
        const context = setup(json);
        const { field, pointer, view } = context;
        pointer("pointerdown", field("grade") as Element, 20, 20);
        pointer("pointermove", view.root, x, y);
        runFrames();
        return context;
    }

    it("sits in the gap before the item the field would come before", () => {
        const { engine, view, pointer } = dragTo(66, 120);
        expect(engine.get("drag")?.to).toEqual({ area: "rows", index: 1 });
        // orchard 10-60, fruit 70-120: the gap's middle, across fruit's row
        expect(
            engine.get("style-by", { part: "drop-indicator", area: "rows" }),
        ).toEqual({
            position: "absolute",
            insetInlineStart: "65px",
            insetBlockStart: "10px",
            blockSize: "30px",
        });
        expect(
            engine.get("part-attributes-by", {
                part: "drop-indicator",
                area: "rows",
            }),
        ).toMatchObject({ "data-index": 1, "data-orientation": "vertical" });
        // no line in an area the drag does not point at
        expect(
            engine.get("style-by", { part: "drop-indicator", area: "cols" }),
        ).toBeUndefined();
        pointer("pointerup", view.root, 66, 120);
    });

    it("sits at the inline start of the first item, and after the last", () => {
        const first = dragTo(15, 120);
        expect(first.engine.get("drag")?.to).toEqual({
            area: "rows",
            index: 0,
        });
        expect(
            first.engine.get("style-by", {
                part: "drop-indicator",
                area: "rows",
            }),
        ).toMatchObject({ insetInlineStart: "10px" });
        first.pointer("pointerup", first.view.root, 15, 120);
        const last = dragTo(400, 120);
        expect(last.engine.get("drag")?.to).toEqual({ area: "rows", index: 2 });
        expect(
            last.engine.get("style-by", {
                part: "drop-indicator",
                area: "rows",
            }),
        ).toEqual({
            position: "absolute",
            insetInlineStart: "120px",
            insetBlockStart: "10px",
            blockSize: "30px",
        });
        last.pointer("pointerup", last.view.root, 400, 120);
    });

    it("sits at the start of an empty area, across it", () => {
        const { engine, view, pointer } = dragTo(300, 220, { cols: [] });
        expect(engine.get("drag")?.to).toEqual({ area: "cols", index: 0 });
        expect(
            engine.get("style-by", { part: "drop-indicator", area: "cols" }),
        ).toEqual({
            position: "absolute",
            insetInlineStart: "0px",
            insetBlockStart: "0px",
            blockSize: "100px",
        });
        pointer("pointerup", view.root, 300, 220);
    });

    it("measures from the inline start in RTL", () => {
        mirrored = true;
        const { engine, field, pointer, view } = setup();
        view.root.style.direction = "rtl";
        // grade is the unused area's first item, at its right side: 540-590
        pointer("pointerdown", field("grade") as Element, 580, 20);
        // orchard 540-590, fruit 480-530: between them
        pointer("pointermove", view.root, 535, 120);
        runFrames();
        expect(engine.get("drag")?.to).toEqual({ area: "rows", index: 1 });
        expect(
            engine.get("style-by", { part: "drop-indicator", area: "rows" }),
        ).toEqual({
            position: "absolute",
            insetInlineStart: "65px",
            insetBlockStart: "10px",
            blockSize: "30px",
        });
        pointer("pointerup", view.root, 535, 120);
    });

    it("is worked out again only when the place changes", () => {
        const { engine, view, pointer } = dragTo(66, 120);
        const line = engine.get("style-by", {
            part: "drop-indicator",
            area: "rows",
        });
        pointer("pointermove", view.root, 67, 121);
        runFrames();
        expect(
            engine.get("style-by", { part: "drop-indicator", area: "rows" }),
        ).toBe(line);
        pointer("pointermove", view.root, 400, 120);
        runFrames();
        expect(
            engine.get("style-by", { part: "drop-indicator", area: "rows" }),
        ).not.toBe(line);
        pointer("pointerup", view.root, 400, 120);
    });

    it("is there for a keyboard drag too, from the rects measured at the grab", () => {
        const { engine, view, field } = setup();
        field("grade")?.focus();
        view.press(" ");
        view.press("ArrowDown");
        view.press("ArrowDown");
        expect(engine.get("drag")?.to).toEqual({ area: "rows", index: 1 });
        expect(
            engine.get("style-by", { part: "drop-indicator", area: "rows" }),
        ).toMatchObject({ insetInlineStart: "65px" });
        view.press("Escape");
    });
});

describe("dropLine()", () => {
    const area = {
        area: "rows",
        top: 100,
        bottom: 300,
        left: 0,
        right: 200,
    } as const;
    /** a list stacking its items: 20px high, 10px apart, 150px wide */
    const stacked = ["a", "b", "c"].map((item, i) => ({
        area: "rows" as const,
        item,
        top: 110 + i * 30,
        bottom: 130 + i * 30,
        left: 10,
        right: 160,
    }));

    it("runs along a list that stacks its items, in the gap", () => {
        expect(dropLine(area, stacked, "x", 1, false)).toEqual({
            inlineStart: 10,
            blockStart: 35,
            inlineSize: 150,
            orientation: "horizontal",
        });
        // after the last, and before the first
        expect(dropLine(area, stacked, "x", 3, false)).toMatchObject({
            blockStart: 90,
        });
        expect(dropLine(area, stacked, "x", 0, false)).toMatchObject({
            blockStart: 10,
        });
        // the dragged item keeps its room: the line in the gap before the item after it
        expect(dropLine(area, stacked, "b", 1, false)).toMatchObject({
            blockStart: 65,
        });
    });

    it("covers the unused area, which has no order", () => {
        expect(
            dropLine({ ...area, area: "unused" }, [], "x", 0, false),
        ).toEqual({
            inlineStart: 0,
            blockStart: 0,
            inlineSize: 200,
            blockSize: 200,
        });
    });
});

describe("the drag preview (style-by drag-preview)", () => {
    it("follows the pointer during a pointer drag, the press kept where it was in the field", () => {
        const { engine, field, pointer, view } = setup();
        // pressed 10px into grade, 10px down
        const { left } = (field("grade") as Element).getBoundingClientRect();
        pointer("pointerdown", field("grade") as Element, left + 10, 20);
        pointer("pointermove", view.root, 66, 120);
        expect(engine.get("style-by", { part: "drag-preview" })).toEqual({
            position: "fixed",
            top: "0px",
            left: "0px",
            transform: "translate(56px, 110px)",
            pointerEvents: "none",
        });
        expect(
            engine.get("part-attributes-by", { part: "drag-preview" }),
        ).toEqual({
            "data-pivot-table-part": "drag-preview",
            "aria-hidden": "true",
            "data-field": "grade",
            "data-area": "unused",
        });
        // the point moves once a frame
        pointer("pointermove", view.root, 100.5, 130);
        expect(engine.get("style-by", { part: "drag-preview" })).toMatchObject({
            transform: "translate(56px, 110px)",
        });
        runFrames();
        expect(engine.get("style-by", { part: "drag-preview" })).toMatchObject({
            transform: "translate(90.5px, 120px)",
        });
        pointer("pointerup", view.root, 100, 130);
        expect(
            engine.get("style-by", { part: "drag-preview" }),
        ).toBeUndefined();
    });

    it("tells only the drag-preview view key on a move that keeps the place", () => {
        const { engine, field, pointer, view } = setup();
        let views = 0;
        let previews = 0;
        engine.adapter.subscribe(() => views++);
        engine.adapter.subscribe(() => previews++, "drag-preview");
        pointer("pointerdown", field("grade") as Element, 20, 20);
        pointer("pointermove", view.root, 66, 120);
        runFrames();
        const before = { views, previews };
        for (let i = 1; i <= 5; i++) {
            pointer("pointermove", view.root, 66 + i, 120 + i);
            runFrames();
        }
        expect(views).toBe(before.views);
        expect(previews).toBe(before.previews + 5);
        // a frame with no move tells nothing
        runFrames();
        expect(previews).toBe(before.previews + 5);
        pointer("pointerup", view.root, 71, 125);
    });

    it("is not there during a keyboard drag", () => {
        const { engine, view, field } = setup();
        field("grade")?.focus();
        view.press(" ");
        expect(engine.get("drag")?.keyboard).toBe(true);
        expect(
            engine.get("style-by", { part: "drag-preview" }),
        ).toBeUndefined();
        view.press("Escape");
    });
});
