// Drag and drop of the fields (`dragAndDrop()` on `/drag-and-drop`) as the Angular directives
// render it: by pointer (the drop indicator only while the drag points at its area, at its index;
// one commit at the drop), by keyboard (Space grabs, the arrows go through the places, Enter
// drops, the focus back on the field), Escape cancelling, and the state on the root, the area and
// the field; the indicator's line from the core (the app's own inline style kept) and the preview
// following the pointer, with no zone.js (the root's own render).
import { ChangeDetectionStrategy, Component, input } from "@angular/core";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
    DragPreview,
    DropIndicator,
    dragAndDrop,
} from "../drag-and-drop/public-api";
import {
    type Announcement,
    type AnyFeature,
    type DefaultTypes,
    PIVOT_TABLE,
    type PivotTableModel,
} from "../src/public-api";
import { layOutAreas, pointer, runFrames } from "./drag-layout";
import {
    AppBody,
    AREAS,
    microtasks,
    modelOf,
    mountApp,
    parts,
    press,
    settle,
} from "./pivot-table";

beforeEach(layOutAreas);
afterEach(() => {
    vi.restoreAllMocks();
});

const field = (name: string) =>
    document.querySelector<HTMLElement>(
        `[data-pivot-table-part="field"][data-field="${name}"]`,
    );
const area = (name: string) =>
    document.querySelector<HTMLElement>(
        `[data-pivot-table-part="area"][data-area="${name}"]`,
    );

/** The app with a drop indicator per area, each classed by its index. */
@Component({
    selector: "indicated-app",
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [PIVOT_TABLE, AppBody, DropIndicator, DragPreview],
    template: `<div [pivotTableRoot]="model()" (announce)="heard().push($event)">
        <app-body />
        @for (area of areas; track area) {
            <div *pivotTableDropIndicator="area; let drop" [class]="'at-' + drop.index" style="inline-size: 2px" [style.block-size.px]="4"></div>
        }
        <div *pivotTableDragPreview="let drag" class="preview">{{ drag.field }} from {{ drag.from }}</div>
    </div>`,
})
class Indicated {
    readonly model =
        input.required<PivotTableModel<DefaultTypes, readonly AnyFeature[]>>();
    readonly heard = input.required<Announcement[]>();
    protected readonly areas = AREAS;
}

async function setup() {
    const model = modelOf({}, { features: [dragAndDrop()] });
    const heard: Announcement[] = [];
    await mountApp({ model, heard }, Indicated);
    return { model, heard, root: parts("root")[0] as HTMLElement };
}

describe("dragging a field by pointer", () => {
    it("shows the place in its area and moves the field at the drop", async () => {
        const { model, root } = await setup();
        const commits: string[] = [];
        model.subscribe((event) => commits.push(event.command));
        expect(parts("drop-indicator")).toEqual([]);
        // format (unused) onto the columns, after year
        pointer("pointerdown", field("format") as Element, 20, 20);
        pointer("pointermove", root, 25, 220);
        pointer("pointermove", root, 90, 220);
        runFrames();
        await microtasks();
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
        await microtasks();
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
        pointer("pointerdown", field("loans") as Element, 80, 20);
        pointer("pointermove", root, 85, 320);
        pointer("pointermove", root, 200, 320);
        runFrames();
        pointer("pointerup", root, 200, 320);
        await settle();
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
        pointer("pointerdown", field("format") as Element, 20, 20);
        pointer("pointermove", root, 25, 120);
        runFrames();
        await microtasks();
        expect(parts("drop-indicator")).toHaveLength(1);
        root.dispatchEvent(
            new KeyboardEvent("keydown", { key: "Escape", bubbles: true }),
        );
        await microtasks();
        expect(model.get("pivot-table-json")).toBe(before);
        expect(parts("drop-indicator")).toEqual([]);
    });
});

describe("dragging a field by keyboard", () => {
    it("grabs with Space, goes through the places, drops with Enter and keeps the focus", async () => {
        const { model, heard } = await setup();
        field("genre")?.focus();
        await microtasks();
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
    it("is placed by the core in the gap, the app's own inline style kept", async () => {
        const { root } = await setup();
        // format (unused) onto the columns, after year (10-60)
        pointer("pointerdown", field("format") as Element, 20, 20);
        pointer("pointermove", root, 25, 220);
        pointer("pointermove", root, 90, 220);
        runFrames();
        await microtasks();
        const indicator = parts("drop-indicator")[0] as HTMLElement;
        expect(indicator.style.position).toBe("absolute");
        expect(indicator.style.insetInlineStart).toBe("60px");
        expect(indicator.style.insetBlockStart).toBe("10px");
        // the app's own block size over the core's
        expect(indicator.style.blockSize).toBe("4px");
        expect(indicator.style.inlineSize).toBe("2px");
        expect(indicator.dataset.orientation).toBe("vertical");
        pointer("pointerup", root, 90, 220);
        await settle();
    });
});

describe("the drag preview", () => {
    it("follows the pointer during a pointer drag only, with no zone.js", async () => {
        const { root } = await setup();
        expect(parts("drag-preview")).toEqual([]);
        const { left } = (field("format") as Element).getBoundingClientRect();
        pointer("pointerdown", field("format") as Element, left + 5, 20);
        pointer("pointermove", root, 25, 220);
        await microtasks();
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
        await microtasks();
        expect(element?.style.transform).toBe("translate(85px, 220px)");
        pointer("pointerup", root, 90, 230);
        await microtasks();
        expect(parts("drag-preview")).toEqual([]);
    });

    it("renders nothing during a keyboard drag", async () => {
        await setup();
        field("genre")?.focus();
        press(" ");
        await microtasks();
        expect(parts("drop-indicator")).toHaveLength(1);
        expect(parts("drag-preview")).toEqual([]);
        press("Escape");
        await settle();
    });
});
