// Drag and drop of the fields (`dragAndDrop()` on `/drag-and-drop`) as the Vue parts render it:
// by pointer (the drop indicator only while the drag points at its area, at its index; one commit
// at the drop), by keyboard (Space grabs, the arrows go through the places, Enter drops, the focus
// back on the field), Escape cancelling, and the state on the root, the area and the field; the
// indicator's line from the core (the app's style over it) and the preview following the pointer.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { dragAndDrop } from "../src/drag-and-drop";
import type { Announcement } from "../src/index";
import {
    App,
    AREAS,
    modelOf,
    mountApp,
    parts,
    press,
    view,
} from "./pivot-table";
import { flush } from "./render-counter";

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

const runFrames = async () => {
    const now = frames;
    frames = [];
    for (const cb of now) cb(0);
    await flush();
};
const pointer = async (type: string, target: Element, x: number, y: number) => {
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
    await flush();
};
const field = (name: string) =>
    document.querySelector<HTMLElement>(
        `[data-pivot-table-part="field"][data-field="${name}"]`,
    );
const area = (name: string) =>
    document.querySelector<HTMLElement>(
        `[data-pivot-table-part="area"][data-area="${name}"]`,
    );

/** The app with a drop indicator per area, each classed by its index through its `#render` slot. */
const Indicated = view(
    "Indicated",
    `<App :model="model" @announce="heard.push($event)">
        <DropIndicator v-for="area in AREAS" :key="area" :area="area">
            <template #render="{ props, state }"><div v-bind="props" :class="'at-' + state.index" style="inline-size: 2px; block-size: 4px" /></template>
        </DropIndicator>
        <DragPreview class="preview" v-slot="{ field, from }">{{ field }} from {{ from }}</DragPreview>
    </App>`,
    {
        props: ["model", "heard"],
        components: { App },
        setup: () => ({ AREAS }),
    },
);

async function setup() {
    const model = modelOf({}, { features: [dragAndDrop()] });
    const heard: Announcement[] = [];
    await mountApp({ model, heard }, { component: Indicated });
    return { model, heard, root: parts("root")[0] as HTMLElement };
}

describe("dragging a field by pointer", () => {
    it("shows the place in its area and moves the field at the drop", async () => {
        const { model, root } = await setup();
        const commits: string[] = [];
        model.subscribe((event) => commits.push(event.command));
        expect(parts("drop-indicator")).toEqual([]);
        // format (unused) onto the columns, after year
        await pointer("pointerdown", field("format") as Element, 20, 20);
        await pointer("pointermove", root, 25, 220);
        await pointer("pointermove", root, 90, 220);
        await runFrames();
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
        await pointer("pointerup", root, 90, 220);
        expect(commits).toEqual(["field.move"]);
        expect(model.get("pivot-table-json").cols).toEqual(["year", "format"]);
        expect(parts("drop-indicator")).toEqual([]);
        expect(root.hasAttribute("data-dragging")).toBe(false);
        // the field list renders the move
        expect(
            [...(area("cols")?.children ?? [])].map((each) =>
                each.textContent?.trim(),
            ),
        ).toEqual(["year", "format"]);
    });

    it("adds a value when a field is dropped on the values area", async () => {
        const { model, root } = await setup();
        await pointer("pointerdown", field("loans") as Element, 80, 20);
        await pointer("pointermove", root, 85, 320);
        await pointer("pointermove", root, 200, 320);
        await runFrames();
        await pointer("pointerup", root, 200, 320);
        expect(
            model
                .get("pivot-table-json")
                .values.map((value) => value.aggregator),
        ).toEqual(["sum", "sum"]);
        expect(parts("value")).toHaveLength(2);
    });

    it("cancels on Escape: nothing is committed", async () => {
        const { model, root } = await setup();
        const before = model.get("pivot-table-json");
        await pointer("pointerdown", field("format") as Element, 20, 20);
        await pointer("pointermove", root, 25, 120);
        await runFrames();
        root.dispatchEvent(
            new KeyboardEvent("keydown", { key: "Escape", bubbles: true }),
        );
        await flush();
        expect(model.get("pivot-table-json")).toBe(before);
        expect(parts("drop-indicator")).toEqual([]);
    });
});

describe("dragging a field by keyboard", () => {
    it("grabs with Space, goes through the places, drops with Enter and keeps the focus", async () => {
        const { model, heard } = await setup();
        field("genre")?.focus();
        await flush();
        expect(field("genre")?.tabIndex).toBe(0);
        await press(" ");
        expect(heard.at(-1)).toMatchObject({
            kind: "drag-over",
            field: "genre",
        });
        expect(parts("drop-indicator")[0]?.dataset).toMatchObject({
            area: "rows",
            index: "1",
        });
        await press("ArrowRight");
        expect(parts("drop-indicator")[0]?.dataset).toMatchObject({
            area: "cols",
            index: "0",
        });
        await press("Enter");
        expect(model.get("pivot-table-json").cols).toEqual(["genre", "year"]);
        expect(heard.at(-1)).toMatchObject({ kind: "drop", field: "genre" });
        expect(document.activeElement).toBe(field("genre"));
        expect(field("genre")?.dataset.area).toBe("cols");
    });
});

describe("the drop indicator's line", () => {
    it("is placed by the core in the gap, the app's style merged over it", async () => {
        const { root } = await setup();
        // format (unused) onto the columns, after year (10-60)
        await pointer("pointerdown", field("format") as Element, 20, 20);
        await pointer("pointermove", root, 25, 220);
        await pointer("pointermove", root, 90, 220);
        await runFrames();
        const indicator = parts("drop-indicator")[0] as HTMLElement;
        expect(indicator.style.position).toBe("absolute");
        expect(indicator.style.insetInlineStart).toBe("60px");
        expect(indicator.style.insetBlockStart).toBe("10px");
        // the app's own block size over the core's
        expect(indicator.style.blockSize).toBe("4px");
        expect(indicator.style.inlineSize).toBe("2px");
        expect(indicator.dataset.orientation).toBe("vertical");
        await pointer("pointerup", root, 90, 220);
    });
});

describe("the drag preview", () => {
    it("follows the pointer during a pointer drag only", async () => {
        const { root } = await setup();
        expect(parts("drag-preview")).toEqual([]);
        const { left } = (field("format") as Element).getBoundingClientRect();
        await pointer("pointerdown", field("format") as Element, left + 5, 20);
        await pointer("pointermove", root, 25, 220);
        const [element, ...others] = parts("drag-preview");
        expect(others).toEqual([]);
        expect(element?.textContent).toBe("format from unused");
        expect(element?.className).toBe("preview");
        expect(element?.getAttribute("aria-hidden")).toBe("true");
        expect(element?.dataset.field).toBe("format");
        expect(element?.style.position).toBe("fixed");
        expect(element?.style.pointerEvents).toBe("none");
        expect(element?.style.transform).toBe("translate(20px, 210px)");
        await pointer("pointermove", root, 90, 230);
        await runFrames();
        expect(element?.style.transform).toBe("translate(85px, 220px)");
        await pointer("pointerup", root, 90, 230);
        expect(parts("drag-preview")).toEqual([]);
    });

    it("renders nothing during a keyboard drag", async () => {
        await setup();
        field("genre")?.focus();
        await press(" ");
        expect(parts("drop-indicator")).toHaveLength(1);
        expect(parts("drag-preview")).toEqual([]);
        await press("Escape");
    });
});
