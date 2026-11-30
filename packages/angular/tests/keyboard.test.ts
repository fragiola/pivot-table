// The keyboard of D6 through the engine, as the Angular directives render it, zoneless: one tab
// stop, the roving focus over every header and cell, the compact rows' tree column (Right expands
// or goes in, Left collapses or goes out), Enter and Space on a group header, the focus kept on its
// stop across a commit, the tabular layout's grid and its toggles (`[pivotTableGroupToggle]`). Each
// key is followed by the microtasks only: the root renders before the next task.
import { ChangeDetectionStrategy, Component, input } from "@angular/core";
import { fireEvent } from "@testing-library/dom";
import { describe, expect, it } from "vitest";
import {
    type AnyFeature,
    type DefaultTypes,
    PIVOT_TABLE,
    type PivotTableModel,
} from "../src/public-api";
import { at, microtasks, modelOf, mountApp, parts, press } from "./pivot-table";

@Component({
    selector: "[tabularCells]",
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [PIVOT_TABLE],
    template: `<ng-container *pivotTableRowCell="let cell">
        @if (cell.part === "header-cell") {
            <th [pivotTableHeaderCell]="cell" #h="pivotTableHeaderCell">
                @if (cell.header.kind === "group") {
                    <button type="button" aria-label="Toggle" [pivotTableGroupToggle]="h.state()"
                        #t="pivotTableGroupToggle">{{ t.state().collapsed ? "+" : "-" }}</button>
                }
            </th>
        } @else if (cell.part === "cell") {
            <td [pivotTableCell]="cell"></td>
        } @else {
            <td pivotTableCorner></td>
        }
    </ng-container>`,
})
class TabularCells {}

@Component({
    selector: "tabular-app",
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [PIVOT_TABLE, TabularCells],
    template: `<div [pivotTableRoot]="model()">
        <table pivotTableTable>
            <tbody pivotTableBody>
                <tr *pivotTableRows="let row" [pivotTableRow]="row.rowIndex" tabularCells></tr>
            </tbody>
        </table>
    </div>`,
})
class Tabular {
    readonly model =
        input.required<PivotTableModel<DefaultTypes, readonly AnyFeature[]>>();
}

const tabStops = () =>
    [...document.querySelectorAll('[tabindex="0"]')].filter((element) =>
        element.matches(
            '[data-pivot-table-part="cell"],[data-pivot-table-part="header-cell"]',
        ),
    );

const focused = () => [
    Number(document.activeElement?.getAttribute("data-row-index")),
    Number(document.activeElement?.getAttribute("data-col-index")),
];

const focus = async (element: HTMLElement | null) => {
    element?.focus();
    await microtasks();
};

describe("the keyboard", () => {
    it("has one tab stop, the first column header, and moves it with the arrows, Home, End and Ctrl", async () => {
        await mountApp({ model: modelOf() });
        expect(tabStops()).toEqual([at(0, 1)]);
        await focus(at(0, 1));
        await press("ArrowDown");
        expect(focused()).toEqual([1, 1]);
        expect(tabStops()).toEqual([at(1, 1)]);
        expect(at(1, 1)?.hasAttribute("data-focused")).toBe(true);
        await press("End");
        expect(focused()).toEqual([1, 3]);
        await press("Home");
        expect(focused()).toEqual([1, 0]);
        await press("End", { ctrlKey: true });
        expect(focused()).toEqual([12, 3]);
        await press("Home", { ctrlKey: true });
        expect(focused()).toEqual([0, 1]);
    });

    it("collapses, expands and goes in and out of a group in the compact tree column", async () => {
        const model = modelOf();
        await mountApp({ model });
        await focus(at(1, 0));
        await press("ArrowLeft");
        expect(
            model.is("group-collapsed", { axis: "rows", key: ["Dockside"] }),
        ).toBe(true);
        // rendered before the next task
        expect(
            parts("row")
                .find((row) => row.dataset.pivotTablePath === "/0")
                ?.getAttribute("aria-expanded"),
        ).toBe("false");
        expect(parts("row")).toHaveLength(1 + 10);
        // the focus stays on the group's header
        expect(document.activeElement).toBe(at(1, 0));
        await press("ArrowRight");
        expect(
            model.is("group-collapsed", { axis: "rows", key: ["Dockside"] }),
        ).toBe(false);
        await press("ArrowRight");
        expect(focused()).toEqual([2, 0]);
        expect(document.activeElement?.textContent).toBe("poetry");
        await press("ArrowLeft");
        expect(focused()).toEqual([1, 0]);
        await press("Enter");
        expect(
            model.is("group-collapsed", { axis: "rows", key: ["Dockside"] }),
        ).toBe(true);
        await press(" ");
        expect(
            model.is("group-collapsed", { axis: "rows", key: ["Dockside"] }),
        ).toBe(false);
    });

    it("keeps the focus on its stop when a command changes the table", async () => {
        const model = modelOf();
        await mountApp({ model });
        // Hillcrest's header (row 4), then Dockside collapses above it: Hillcrest moves up by 2
        await focus(at(4, 0));
        expect(document.activeElement?.textContent).toBe("Hillcrest");
        model.run("group.toggle", { axis: "rows", key: ["Dockside"] });
        await microtasks();
        expect(document.activeElement?.textContent).toBe("Hillcrest");
        expect(focused()).toEqual([2, 0]);
    });

    it("is a grid in the tabular layout, its group headers toggled by [pivotTableGroupToggle]", async () => {
        const model = modelOf({ rowLayout: "tabular" });
        await mountApp({ model }, Tabular);
        expect(parts("table")[0]?.getAttribute("role")).toBe("grid");
        // a row header per row field, the branch spanning its genres and its subtotal
        const dockside = at(1, 0) as HTMLElement;
        expect(dockside.getAttribute("rowspan")).toBe("3");
        const button = dockside.querySelector("button") as HTMLButtonElement;
        expect(button.getAttribute("aria-expanded")).toBe("true");
        expect(button.tabIndex).toBe(-1);
        expect(button.dataset.pivotTablePart).toBe("toggle");
        fireEvent.click(button);
        await microtasks();
        expect(
            model.is("group-collapsed", { axis: "rows", key: ["Dockside"] }),
        ).toBe(true);
        expect(
            at(1, 0)?.querySelector("button")?.getAttribute("aria-expanded"),
        ).toBe("false");
        expect(at(1, 0)?.querySelector("button")?.textContent).toBe("+");
        // Left and Right only move in the tabular layout
        await focus(at(1, 0));
        await press("ArrowRight");
        expect(focused()).toEqual([1, 2]);
        // a key on the toggle (an app control) is the app's: the table leaves it alone
        await focus(at(4, 0));
        const key = new KeyboardEvent("keydown", {
            key: "ArrowDown",
            bubbles: true,
            cancelable: true,
        });
        at(4, 0)?.querySelector("button")?.dispatchEvent(key);
        expect(key.defaultPrevented).toBe(false);
    });
});
