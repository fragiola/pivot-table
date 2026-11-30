// Drag and drop of the fields (`dragAndDrop()` on `/drag-and-drop`) as the React parts render it:
// by pointer (the drop indicator only while the drag points at its area, at its index; one commit
// at the drop), by keyboard (Space grabs, the arrows go through the places, Enter drops, the focus
// back on the field), Escape cancelling, and the state on the root, the area and the field; the
// indicator's line from the core (the app's style over it) and the preview following the pointer.
import { act, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DragPreview, DropIndicator, dragAndDrop } from "../src/drag-and-drop";
import type { Announcement } from "../src/index";
import { App, AREAS, modelOf, parts, press } from "./pivot-table";

let frames: FrameRequestCallback[] = [];
beforeEach(() => {
    frames = [];
    // a layout for jsdom: each area a strip 100px high, its items 50px wide, 60px apart
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(
        function layout(this: Element) {
            const area = this.closest('[data-pivot-table-part="area"]');
            const top =
                AREAS.indexOf(area?.getAttribute("data-area") as never) * 100;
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
const field = (name: string) =>
    document.querySelector<HTMLElement>(
        `[data-pivot-table-part="field"][data-field="${name}"]`,
    );
const area = (name: string) =>
    document.querySelector<HTMLElement>(
        `[data-pivot-table-part="area"][data-area="${name}"]`,
    );

function setup(extra?: React.ReactNode) {
    const model = modelOf({}, { features: [dragAndDrop()] });
    const heard: Announcement[] = [];
    render(
        <App
            model={model}
            onAnnounce={(announcement) => heard.push(announcement)}
        >
            {AREAS.map((each) => (
                <DropIndicator
                    key={each}
                    area={each}
                    className={(state) => `at-${state.index}`}
                    style={{ inlineSize: "2px", blockSize: "4px" }}
                />
            ))}
            {extra}
        </App>,
    );
    return { model, heard, root: parts("root")[0] as HTMLElement };
}

describe("dragging a field by pointer", () => {
    it("shows the place in its area and moves the field at the drop", () => {
        const { model, root } = setup();
        const commits: string[] = [];
        model.subscribe((event) => commits.push(event.command));
        expect(parts("drop-indicator")).toEqual([]);
        // format (unused) onto the columns, after year
        pointer("pointerdown", field("format") as Element, 20, 20);
        pointer("pointermove", root, 25, 220);
        pointer("pointermove", root, 90, 220);
        runFrames();
        expect(root.hasAttribute("data-dragging")).toBe(true);
        expect(field("format")?.hasAttribute("data-dragging")).toBe(true);
        expect(area("cols")?.hasAttribute("data-drop-target")).toBe(true);
        expect(area("rows")?.hasAttribute("data-drop-target")).toBe(false);
        const [indicator, ...others] = parts("drop-indicator");
        expect(others).toEqual([]);
        expect(indicator?.dataset.area).toBe("cols");
        expect(indicator?.dataset.index).toBe("1");
        expect(indicator?.className).toBe("at-1");
        expect(indicator?.getAttribute("aria-hidden")).toBe("true");
        pointer("pointerup", root, 90, 220);
        expect(commits).toEqual(["field.move"]);
        expect(model.get("pivot-table-json").cols).toEqual(["year", "format"]);
        expect(parts("drop-indicator")).toEqual([]);
        expect(root.hasAttribute("data-dragging")).toBe(false);
        // the field list renders the move
        expect(
            [...(area("cols")?.children ?? [])].map((each) => each.textContent),
        ).toEqual(["year", "format"]);
    });

    it("adds a value when a field is dropped on the values area", () => {
        const { model, root } = setup();
        pointer("pointerdown", field("loans") as Element, 80, 20);
        pointer("pointermove", root, 85, 320);
        pointer("pointermove", root, 200, 320);
        runFrames();
        pointer("pointerup", root, 200, 320);
        expect(
            model
                .get("pivot-table-json")
                .values.map((value) => value.aggregator),
        ).toEqual(["sum", "sum"]);
        expect(parts("value")).toHaveLength(2);
    });

    it("cancels on Escape: nothing is committed", () => {
        const { model, root } = setup();
        const before = model.get("pivot-table-json");
        pointer("pointerdown", field("format") as Element, 20, 20);
        pointer("pointermove", root, 25, 120);
        runFrames();
        act(() => {
            root.dispatchEvent(
                new KeyboardEvent("keydown", { key: "Escape", bubbles: true }),
            );
        });
        expect(model.get("pivot-table-json")).toBe(before);
        expect(parts("drop-indicator")).toEqual([]);
    });
});

describe("dragging a field by keyboard", () => {
    it("grabs with Space, goes through the places, drops with Enter and keeps the focus", () => {
        const { model, heard } = setup();
        act(() => field("genre")?.focus());
        expect(field("genre")?.tabIndex).toBe(0);
        press(" ");
        expect(heard.at(-1)).toMatchObject({
            kind: "drag-over",
            field: "genre",
        });
        expect(parts("drop-indicator")[0]?.dataset).toMatchObject({
            area: "rows",
            index: "1",
        });
        press("ArrowRight");
        expect(parts("drop-indicator")[0]?.dataset).toMatchObject({
            area: "cols",
            index: "0",
        });
        press("Enter");
        expect(model.get("pivot-table-json").cols).toEqual(["genre", "year"]);
        expect(heard.at(-1)).toMatchObject({ kind: "drop", field: "genre" });
        expect(document.activeElement).toBe(field("genre"));
        expect(field("genre")?.dataset.area).toBe("cols");
    });
});

describe("the drop indicator's line", () => {
    it("is placed by the core in the gap, the app's style merged over it", () => {
        const { root } = setup();
        // format (unused) onto the columns, after year (10-60)
        pointer("pointerdown", field("format") as Element, 20, 20);
        pointer("pointermove", root, 25, 220);
        pointer("pointermove", root, 90, 220);
        runFrames();
        const indicator = parts("drop-indicator")[0] as HTMLElement;
        expect(indicator.style.position).toBe("absolute");
        expect(indicator.style.insetInlineStart).toBe("60px");
        expect(indicator.style.insetBlockStart).toBe("10px");
        // the app's own block size over the core's
        expect(indicator.style.blockSize).toBe("4px");
        expect(indicator.style.inlineSize).toBe("2px");
        expect(indicator.dataset.orientation).toBe("vertical");
        pointer("pointerup", root, 90, 220);
    });
});

describe("the drag preview", () => {
    const preview = (
        <DragPreview
            className="preview"
            render={(props, state) => (
                <div {...props}>
                    {state.field} from {state.from}
                </div>
            )}
        />
    );

    it("follows the pointer during a pointer drag only", () => {
        const { root } = setup(preview);
        expect(parts("drag-preview")).toEqual([]);
        const { left } = (field("format") as Element).getBoundingClientRect();
        pointer("pointerdown", field("format") as Element, left + 5, 20);
        pointer("pointermove", root, 25, 220);
        const [element, ...others] = parts("drag-preview");
        expect(others).toEqual([]);
        expect(element?.textContent).toBe("format from unused");
        expect(element?.className).toBe("preview");
        expect(element?.getAttribute("aria-hidden")).toBe("true");
        expect(element?.dataset.field).toBe("format");
        expect(element?.style.position).toBe("fixed");
        expect(element?.style.pointerEvents).toBe("none");
        expect(element?.style.transform).toBe("translate(20px, 210px)");
        pointer("pointermove", root, 90, 230);
        runFrames();
        expect(element?.style.transform).toBe("translate(85px, 220px)");
        pointer("pointerup", root, 90, 230);
        expect(parts("drag-preview")).toEqual([]);
    });

    it("renders nothing during a keyboard drag", () => {
        setup(preview);
        act(() => field("genre")?.focus());
        press(" ");
        expect(parts("drop-indicator")).toHaveLength(1);
        expect(parts("drag-preview")).toEqual([]);
        press("Escape");
    });
});
