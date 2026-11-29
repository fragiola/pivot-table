// @vitest-environment jsdom
// The drag-and-drop feature (D10): a field moved between the areas and within one by pointer (rects
// measured once at the start, the place worked out once a frame, `model.can` vetoes hiding it,
// Escape and a lost capture cancelling) and by keyboard (every allowed place, in the areas' order).
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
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
 * 50px wide in a row, 60px apart. Every read is counted.
 */
let reads = 0;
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
        left: 10 + j * 60,
        right: 60 + j * 60,
    } as DOMRect;
}

let frames: FrameRequestCallback[] = [];
let views: ReturnType<typeof render>[] = [];
beforeEach(() => {
    reads = 0;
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
