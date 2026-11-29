// The keyboard of D6 through the engine, as the Vue parts render it: one tab stop, the roving focus
// over every header and cell, the compact rows' tree column (Right expands or goes in, Left
// collapses or goes out), Enter and Space on a group header, the focus kept on its stop across a
// commit, the tabular layout's grid and its toggles wired by `useGroupToggle`.
import { fireEvent } from "@testing-library/dom";
import { describe, expect, it } from "vitest";
import { type HeaderGridCell, useGroupToggle } from "../src/index";
import { at, modelOf, mountApp, parts, press, view } from "./pivot-table";
import { flush } from "./render-counter";

const Toggle = view<{ cell: HeaderGridCell }>(
    "Toggle",
    `<button type="button" v-bind="props" aria-label="Toggle">{{ state.collapsed ? "+" : "-" }}</button>`,
    {
        props: ["cell"],
        setup: (props) =>
            useGroupToggle(() => ({
                axis: props.cell.axis,
                key: props.cell.header.key,
            })),
    },
);

const TabularRow = view(
    "TabularRow",
    `<PivotTable.Row :row-index="rowIndex" v-slot="{ cell }">
        <PivotTable.HeaderCell v-if="cell.part === 'header-cell'" :cell="cell">
            <Toggle v-if="cell.header.kind === 'group'" :cell="cell" />
        </PivotTable.HeaderCell>
        <PivotTable.Cell v-else-if="cell.part === 'cell'" :cell="cell" />
        <PivotTable.Corner v-else />
    </PivotTable.Row>`,
    { props: ["rowIndex"], components: { Toggle } },
);

const Tabular = view(
    "Tabular",
    `<PivotTable.Root :model="model">
        <PivotTable.Table>
            <PivotTable.Body>
                <PivotTable.Rows v-slot="{ row }"><TabularRow :row-index="row.rowIndex" /></PivotTable.Rows>
            </PivotTable.Body>
        </PivotTable.Table>
    </PivotTable.Root>`,
    { props: ["model"], components: { TabularRow } },
);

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
    await flush();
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
        expect(
            parts("row")
                .find((row) => row.dataset.pivotTablePath === "/0")
                ?.getAttribute("aria-expanded"),
        ).toBe("false");
        // the focus stays on the group's header, rendered again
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
        await flush();
        expect(document.activeElement?.textContent).toBe("Hillcrest");
        expect(focused()).toEqual([2, 0]);
    });

    it("is a grid in the tabular layout, its group headers toggled by a button wired by useGroupToggle", async () => {
        const model = modelOf({ rowLayout: "tabular" });
        await mountApp({ model }, { component: Tabular });
        expect(parts("table")[0]?.getAttribute("role")).toBe("grid");
        // a row header per row field, the branch spanning its genres and its subtotal
        const dockside = at(1, 0) as HTMLElement;
        expect(dockside.getAttribute("rowspan")).toBe("3");
        const button = dockside.querySelector("button") as HTMLButtonElement;
        expect(button.getAttribute("aria-expanded")).toBe("true");
        expect(button.tabIndex).toBe(-1);
        expect(button.dataset.pivotTablePart).toBe("toggle");
        fireEvent.click(button);
        await flush();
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
