// Render-count gates (Epic #9's, packages/react's and packages/vue's in Angular, every view's
// refreshes counted by its template): a cell's view refreshes only when its own value or attributes
// change, and its content (`CellText`, the app's formatting) only when its state does. Collapsing
// a group refreshes no cell outside it but the ones it moved (their view takes their new place, the
// content never runs); changing one filter value refreshes only the cells whose value changed; a
// drag's frame refreshes only the drop indicator, and a pointer move that keeps the place no view
// at all (the preview's position is written by an effect); a focus move only the two stops; a new pageSize
// nothing; `injectPivotTableState` only when its selection changes. The part
// attributes are written by effects, never by refreshing the app's views.
import { ChangeDetectionStrategy, Component, input } from "@angular/core";
import { fireEvent } from "@testing-library/dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
    DragPreview,
    DropIndicator,
    dragAndDrop,
} from "../drag-and-drop/public-api";
import {
    type AnyFeature,
    createPivotTableRef,
    type DefaultTypes,
    injectPivotTableState,
    PIVOT_TABLE,
    type PivotTableModel,
    type PivotTableRef,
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

/** The app with a drop indicator and a drag preview, their views counted. */
@Component({
    selector: "previewed-app",
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [PIVOT_TABLE, AppBody, DropIndicator, DragPreview],
    template: `<div [pivotTableRoot]="model()">
        <app-body />
        <div *pivotTableDropIndicator="'rows'">{{ seen("DropIndicator") }}</div>
        <div *pivotTableDragPreview="let drag">{{ seen("DragPreview") }}{{ drag.field }}</div>
    </div>`,
})
class Previewed {
    readonly model =
        input.required<PivotTableModel<DefaultTypes, readonly AnyFeature[]>>();
    protected readonly seen = seen;
}

describe("a pointer move", () => {
    afterEach(() => {
        vi.restoreAllMocks();
    });

    it("refreshes no view when the place stays: only the preview's position is written", async () => {
        layOutAreas();
        const model = modelOf({}, { features: [dragAndDrop()] });
        await mountApp({ model }, Previewed);
        const root = parts("root")[0] as HTMLElement;
        const field = document.querySelector(
            '[data-field="format"]',
        ) as Element;
        pointer("pointerdown", field, 20, 20);
        pointer("pointermove", root, 25, 120);
        pointer("pointermove", root, 66, 120);
        runFrames();
        await settle();
        const preview = parts("drag-preview")[0] as HTMLElement;
        const before = preview.style.transform;
        // between branch and genre still: the place is the same
        const count = await countRenders(() => {
            pointer("pointermove", root, 68, 125);
            runFrames();
        });
        expect(preview.style.transform).not.toBe(before);
        expect(count).toEqual({});
        pointer("pointerup", root, 68, 125);
        await settle();
    });
});

/** The app with a page size and a ref. */
@Component({
    selector: "paged-app",
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [PIVOT_TABLE, AppBody],
    template: `<div [pivotTableRoot]="model()" [pageSize]="pageSize()" [pivotTableRef]="ref()"><app-body /></div>`,
})
class Paged {
    readonly model =
        input.required<PivotTableModel<DefaultTypes, readonly AnyFeature[]>>();
    readonly pageSize = input<number | undefined>();
    readonly ref = input.required<PivotTableRef>();
}

describe("a new pageSize", () => {
    it("is applied to the same engine: no view refreshes, PageDown moves by it", async () => {
        const model = modelOf();
        const ref = createPivotTableRef();
        const fixture = await mountApp({ model, pageSize: 2, ref }, Paged);
        const engine = ref.current?.engine;
        at(1, 1)?.focus();
        fireEvent.keyDown(at(1, 1) as HTMLElement, { key: "PageDown" });
        await settle();
        expect(document.activeElement).toBe(at(3, 1));
        const count = await countRenders(() => {
            fixture.componentRef.setInput("pageSize", 5);
        });
        expect(ref.current?.engine).toBe(engine);
        expect(count).toEqual({});
        fireEvent.keyDown(at(3, 1) as HTMLElement, { key: "PageDown" });
        await settle();
        expect(document.activeElement).toBe(at(8, 1));
    });
});

/** The document's rows, selected with `injectPivotTableState`. */
@Component({
    selector: "row-fields",
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `{{ seen("RowFields") }}<output>{{ rows().join(",") }}</output>`,
})
class RowFields {
    protected readonly seen = seen;
    protected readonly rows = injectPivotTableState(
        (model) => model.get("pivot-table-json").rows,
    );
}

/** The app with `RowFields` inside its root. */
@Component({
    selector: "selected-app",
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [PIVOT_TABLE, AppBody, RowFields],
    template: `<div [pivotTableRoot]="model()"><app-body /><row-fields /></div>`,
})
class Selected {
    readonly model =
        input.required<PivotTableModel<DefaultTypes, readonly AnyFeature[]>>();
}

/** The count of the rows of a model given outside a root, compared by their names. */
@Component({
    selector: "row-count",
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `{{ seen("RowCount") }}<span>{{ rows().length }}</span>`,
})
class RowCount {
    static model: PivotTableModel;
    protected readonly seen = seen;
    protected readonly rows = injectPivotTableState(
        (m) => [...m.get("pivot-table-json").rows],
        { model: RowCount.model, isEqual: (a, b) => a.join() === b.join() },
    );
}

describe("injectPivotTableState", () => {
    it("refreshes a view when its selection changes, and not otherwise", async () => {
        const model = modelOf();
        await mountApp({ model }, Selected);
        const output = document.querySelector("output") as HTMLElement;
        expect(output.textContent).toBe("branch,genre");
        const outside = await countRenders(() => {
            model.run("totals.set", { rows: false });
            model.run("group.toggle", { axis: "rows", key: ["Dockside"] });
        });
        expect(outside.RowFields).toBeUndefined();
        const inside = await countRenders(() => {
            model.run("field.move", {
                field: "format",
                to: { area: "rows", index: 2 },
            });
        });
        expect(inside.RowFields).toBe(1);
        expect(output.textContent).toBe("branch,genre,format");
    });

    it("keeps an equal selection with isEqual, and reads a model given outside a root", async () => {
        const model = modelOf();
        RowCount.model = model;
        const fixture = await mountApp({}, RowCount);
        const same = await countRenders(() => {
            model.run("totals.set", { rows: false });
        });
        expect(same.RowCount).toBeUndefined();
        const moved = await countRenders(() => {
            model.run("field.move", { field: "genre", to: { area: "unused" } });
        });
        expect(moved.RowCount).toBe(1);
        expect(fixture.nativeElement.textContent).toBe("1");
        fixture.destroy();
    });
});
