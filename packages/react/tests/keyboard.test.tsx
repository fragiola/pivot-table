// The keyboard of D6 through the engine, as the React parts render it: one tab stop, the roving
// focus over every header and cell, the compact rows' tree column (Right expands or goes in, Left
// collapses or goes out), Enter and Space on a group header, the focus kept on its stop across a
// commit, the tabular layout's grid and its toggles wired by `useGroupToggle`.
import { act, fireEvent, render } from "@testing-library/react";
import * as React from "react";
import { describe, expect, it } from "vitest";
import {
    type GridCell,
    type HeaderGridCell,
    PivotTable,
    useGroupToggle,
} from "../src/index";
import { App, at, modelOf, parts, press } from "./pivot-table";

function Toggle(props: { cell: HeaderGridCell }) {
    const { state, props: toggle } = useGroupToggle({
        axis: props.cell.axis,
        key: props.cell.header.key,
    });
    return (
        <button type="button" {...toggle} aria-label="Toggle">
            {state.collapsed ? "+" : "-"}
        </button>
    );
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

describe("the keyboard", () => {
    it("has one tab stop, the first column header, and moves it with the arrows, Home, End and Ctrl", () => {
        render(<App model={modelOf()} />);
        expect(tabStops()).toEqual([at(0, 1)]);
        act(() => at(0, 1)?.focus());
        press("ArrowDown");
        expect(focused()).toEqual([1, 1]);
        expect(tabStops()).toEqual([at(1, 1)]);
        expect(at(1, 1)?.hasAttribute("data-focused")).toBe(true);
        press("End");
        expect(focused()).toEqual([1, 3]);
        press("Home");
        expect(focused()).toEqual([1, 0]);
        press("End", { ctrlKey: true });
        expect(focused()).toEqual([12, 3]);
        press("Home", { ctrlKey: true });
        expect(focused()).toEqual([0, 1]);
    });

    it("collapses, expands and goes in and out of a group in the compact tree column", () => {
        const model = modelOf();
        render(<App model={model} />);
        act(() => at(1, 0)?.focus());
        press("ArrowLeft");
        expect(
            model.is("group-collapsed", { axis: "rows", key: ["Dockside"] }),
        ).toBe(true);
        expect(
            parts("row")
                .find((row) => row.dataset.pivotTablePath === "/0")
                ?.getAttribute("aria-expanded"),
        ).toBe("false");
        // the focus stays on the group's header, rendered again
        expect(document.activeElement).toBe(at(1, 0));
        press("ArrowRight");
        expect(
            model.is("group-collapsed", { axis: "rows", key: ["Dockside"] }),
        ).toBe(false);
        press("ArrowRight");
        expect(focused()).toEqual([2, 0]);
        expect(document.activeElement?.textContent).toBe("poetry");
        press("ArrowLeft");
        expect(focused()).toEqual([1, 0]);
        press("Enter");
        expect(
            model.is("group-collapsed", { axis: "rows", key: ["Dockside"] }),
        ).toBe(true);
        press(" ");
        expect(
            model.is("group-collapsed", { axis: "rows", key: ["Dockside"] }),
        ).toBe(false);
    });

    it("works under StrictMode's double mount", () => {
        const model = modelOf();
        render(
            <React.StrictMode>
                <App model={model} />
            </React.StrictMode>,
        );
        act(() => at(1, 0)?.focus());
        press("ArrowLeft");
        expect(
            model.is("group-collapsed", { axis: "rows", key: ["Dockside"] }),
        ).toBe(true);
        expect(document.activeElement).toBe(at(1, 0));
        press("ArrowDown");
        expect(document.activeElement?.textContent).toBe("Hillcrest");
    });

    it("keeps the focus on its stop when a command changes the table", () => {
        const model = modelOf();
        render(<App model={model} />);
        // Hillcrest's header (row 4), then Dockside collapses above it: Hillcrest moves up by 2
        act(() => at(4, 0)?.focus());
        expect(document.activeElement?.textContent).toBe("Hillcrest");
        act(() => {
            model.run("group.toggle", { axis: "rows", key: ["Dockside"] });
        });
        expect(document.activeElement?.textContent).toBe("Hillcrest");
        expect(focused()).toEqual([2, 0]);
    });

    it("is a grid in the tabular layout, its group headers toggled by a button wired by useGroupToggle", () => {
        const cell = (each: GridCell) =>
            each.part === "header-cell" ? (
                <PivotTable.HeaderCell cell={each}>
                    {each.header.kind === "group" && <Toggle cell={each} />}
                </PivotTable.HeaderCell>
            ) : each.part === "cell" ? (
                <PivotTable.Cell cell={each} />
            ) : (
                <PivotTable.Corner />
            );
        const model = modelOf({ rowLayout: "tabular" });
        render(
            <PivotTable.Root model={model}>
                <PivotTable.Table>
                    <PivotTable.Body>
                        <PivotTable.Rows>
                            {(row) => (
                                <PivotTable.Row rowIndex={row.rowIndex}>
                                    {cell}
                                </PivotTable.Row>
                            )}
                        </PivotTable.Rows>
                    </PivotTable.Body>
                </PivotTable.Table>
            </PivotTable.Root>,
        );
        expect(parts("table")[0]?.getAttribute("role")).toBe("grid");
        // a row header per row field, the branch spanning its genres and its subtotal
        const dockside = at(1, 0) as HTMLElement;
        expect(dockside.getAttribute("rowspan")).toBe("3");
        const button = dockside.querySelector("button") as HTMLButtonElement;
        expect(button.getAttribute("aria-expanded")).toBe("true");
        expect(button.tabIndex).toBe(-1);
        expect(button.dataset.pivotTablePart).toBe("toggle");
        fireEvent.click(button);
        expect(
            model.is("group-collapsed", { axis: "rows", key: ["Dockside"] }),
        ).toBe(true);
        expect(
            at(1, 0)?.querySelector("button")?.getAttribute("aria-expanded"),
        ).toBe("false");
        expect(at(1, 0)?.querySelector("button")?.textContent).toBe("+");
        // Left and Right only move in the tabular layout
        act(() => at(1, 0)?.focus());
        press("ArrowRight");
        expect(focused()).toEqual([1, 2]);
        // a key on the toggle (an app control) is the app's: the table leaves it alone
        act(() => at(4, 0)?.focus());
        const key = new KeyboardEvent("keydown", {
            key: "ArrowDown",
            bubbles: true,
            cancelable: true,
        });
        act(() => {
            at(4, 0)?.querySelector("button")?.dispatchEvent(key);
        });
        expect(key.defaultPrevented).toBe(false);
    });
});
