// Render-count gates (Epic #9's, packages/react's and packages/vue's in Angular, every view's
// refreshes counted by its template): a cell's view refreshes only when its own value or attributes
// change, and its content (`CellText`, the app's formatting) only when its state does. Collapsing
// a group refreshes no cell outside it but the ones it moved (their view takes their new place, the
// content never runs); changing one filter value refreshes only the cells whose value changed; a
// drag's frame refreshes only the drop indicator; a focus move only the two stops. The part
// attributes are written by effects, never by refreshing the app's views.
import { ChangeDetectionStrategy, Component, input } from "@angular/core";
import { fireEvent } from "@testing-library/dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DropIndicator, dragAndDrop } from "../drag-and-drop/public-api";
import {
    type AnyFeature,
    type DefaultTypes,
    PIVOT_TABLE,
    type PivotTableModel,
} from "../src/public-api";
import { layOutAreas, pointer, runFrames } from "./drag-layout";
import {
    AppBody,
    at,
    countRenders,
    modelOf,
    mountApp,
    parts,
    seen,
    settle,
} from "./pivot-table";

/** The text of every value cell, by its grid position. */
const cellTexts = () =>
    new Map(
        parts("cell").map((cell) => [
            `${cell.dataset.rowIndex}:${cell.dataset.colIndex}`,
            cell.textContent,
        ]),
    );

describe("collapsing a group", () => {
    it("refreshes no cell outside it but the ones it moved, and no cell's content", async () => {
        const model = modelOf();
        await mountApp({ model });
        // Dockside's rows are 1-3; below them 9 row lines of 3 cells each move up by 2
        const below = parts("cell").filter(
            (cell) => Number(cell.dataset.rowIndex) > 3,
        ).length;
        const count = await countRenders(() => {
            model.run("group.toggle", { axis: "rows", key: ["Dockside"] });
        });
        expect(parts("row")).toHaveLength(1 + 10);
        // no cell's content (the app's formatting) runs again, inside or outside the group
        expect(count.CellText).toBeUndefined();
        // only the moved cells' views refresh, for their new place
        expect(count.Cell).toBe(below);
        // the group's own header shows the new state; the headers above and below it none
        expect(count.HeaderText).toBe(1);
    });

    it("refreshes no cell at all when nothing outside it moves", async () => {
        const model = modelOf({ totals: { rows: false } });
        await mountApp({ model });
        const count = await countRenders(() => {
            model.run("group.toggle", { axis: "rows", key: ["Millbrook"] });
        });
        expect(count.Cell).toBeUndefined();
        expect(count.CellText).toBeUndefined();
        // the rows above it, their headers and their cells: none
        expect(count.Row).toBe(1);
        expect(count.HeaderCell).toBe(1);
    });
});

describe("changing one filter value", () => {
    it("refreshes only the cells whose value changed", async () => {
        const model = modelOf({ cols: ["year"] });
        await mountApp({ model });
        const before = cellTexts();
        const count = await countRenders(() => {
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
        expect(count.Cell).toBe(changed);
        expect(count.CellText).toBe(changed);
        // no row and no header refreshes: the lines are the same
        expect(count.Row).toBeUndefined();
        expect(count.HeaderCell).toBeUndefined();
    });
});

describe("a focus move", () => {
    it("refreshes the stop it leaves and the one it takes", async () => {
        const model = modelOf();
        await mountApp({ model });
        at(1, 1)?.focus();
        await settle();
        const count = await countRenders(() => {
            fireEvent.keyDown(at(1, 1) as HTMLElement, { key: "ArrowRight" });
        });
        expect(document.activeElement).toBe(at(1, 2));
        // the two cells, and their content (its state says which is the tab stop)
        expect(count).toEqual({ Cell: 2, CellText: 2 });
    });
});

/** The app with one drop indicator, its view counted. */
@Component({
    selector: "indicated-app",
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [PIVOT_TABLE, AppBody, DropIndicator],
    template: `<div [pivotTableRoot]="model()">
        <app-body />
        <div *pivotTableDropIndicator="'rows'; let drop" [class]="'at-' + drop.index">{{ seen("DropIndicator") }}</div>
    </div>`,
})
class Indicated {
    readonly model =
        input.required<PivotTableModel<DefaultTypes, readonly AnyFeature[]>>();
    protected readonly seen = seen;
}

describe("a drag frame", () => {
    afterEach(() => {
        vi.restoreAllMocks();
    });

    it("refreshes only the drop indicator", async () => {
        layOutAreas();
        const model = modelOf({}, { features: [dragAndDrop()] });
        await mountApp({ model }, Indicated);
        const root = parts("root")[0] as HTMLElement;
        const field = document.querySelector(
            '[data-field="format"]',
        ) as Element;
        // format (unused) over the rows, before branch (10-60), then between branch and genre
        pointer("pointerdown", field, 20, 20);
        pointer("pointermove", root, 25, 120);
        pointer("pointermove", root, 20, 120);
        runFrames();
        await settle();
        expect(parts("drop-indicator")[0]?.dataset.index).toBe("0");
        pointer("pointermove", root, 66, 120);
        const count = await countRenders(runFrames);
        expect(parts("drop-indicator")[0]?.dataset.index).toBe("1");
        expect(count).toEqual({ DropIndicator: 1 });
        pointer("pointerup", root, 66, 120);
        await settle();
        expect(model.get("pivot-table-json").rows).toEqual([
            "branch",
            "format",
            "genre",
        ]);
    });
});
