// The primitive contract in Angular (`guidelines/components/primitives.md#in-vue-and-angular`):
// the directives sit on the app's own elements (that is Angular's `render`), whose other
// attributes, classes and listeners stay the app's; the state through `exportAs`; a template
// reference variable is the element; the structural style wins over the app's; boolean `data-*`
// present or absent, a part attribute on every element the package touches, the roles of D6, and
// no text or class name of the package's own.
import {
    ChangeDetectionStrategy,
    Component,
    type ElementRef,
    input,
    viewChild,
} from "@angular/core";
import { fireEvent } from "@testing-library/dom";
import { describe, expect, it, vi } from "vitest";
import { dragAndDrop } from "../drag-and-drop/public-api";
import {
    type AnyFeature,
    type DefaultTypes,
    type FieldState,
    PIVOT_TABLE,
    type PivotTableModel,
    PivotTableRoot,
    PivotTableTable,
} from "../src/public-api";
import { virtualization } from "../virtualization/public-api";
import { at, modelOf, mountApp, parts, settle } from "./pivot-table";

type Model = PivotTableModel<DefaultTypes, readonly AnyFeature[]>;

/** A row whose parts get no content: what the package renders of its own. */
@Component({
    selector: "[bareCells]",
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [PIVOT_TABLE],
    template: `<ng-container *pivotTableRowCell="let cell">
        @if (cell.part === "corner") {
            <td pivotTableCorner></td>
        } @else if (cell.part === "header-cell") {
            <th [pivotTableHeaderCell]="cell"></th>
        } @else {
            <td [pivotTableCell]="cell"></td>
        }
    </ng-container>`,
})
class BareCells {}

@Component({
    selector: "bare-app",
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [PIVOT_TABLE, BareCells],
    template: `<div [pivotTableRoot]="model()">
        <div pivotTableAreas>
            <div pivotTableArea="rows"><div *pivotTableAreaItem="let item" [pivotTableField]="item"></div></div>
            <div pivotTableArea="values"><div *pivotTableAreaItem="let item" [pivotTableValue]="item"></div></div>
        </div>
        <table pivotTableTable>
            <thead pivotTableHead><tr *pivotTableCols="let rowIndex" [pivotTableRow]="rowIndex" bareCells></tr></thead>
            <tbody pivotTableBody><tr *pivotTableRows="let row" [pivotTableRow]="row.rowIndex" bareCells></tr></tbody>
        </table>
    </div>`,
})
class Bare {
    readonly model = input.required<Model>();
}

describe("the primitive contract", () => {
    it("puts a part attribute on every element, and no text or class name of its own", async () => {
        const fixture = await mountApp({ model: modelOf() }, Bare);
        const root = parts("root")[0] as HTMLElement;
        const elements = [...root.querySelectorAll("*")];
        expect(elements.length).toBeGreaterThan(40);
        for (const element of [root, ...elements]) {
            expect(
                element.getAttribute("data-pivot-table-part"),
                element.outerHTML,
            ).toBeTruthy();
            expect(element.getAttribute("class")).toBe(null);
            expect(element.getAttribute("aria-label")).toBe(null);
        }
        expect(root.textContent?.trim()).toBe("");
        fixture.destroy();
    });

    it("gives the roles of D6: a treegrid of rows, row headers, column headers and grid cells", async () => {
        await mountApp({ model: modelOf() });
        expect(parts("table")[0]?.getAttribute("role")).toBe("treegrid");
        expect(parts("head")[0]?.getAttribute("role")).toBe("rowgroup");
        expect(
            parts("row").every((row) => row.getAttribute("role") === "row"),
        ).toBe(true);
        const group = parts("row").find(
            (row) => row.dataset.pivotTablePath === "/0",
        );
        expect(group?.getAttribute("aria-level")).toBe("1");
        expect(group?.getAttribute("aria-expanded")).toBe("true");
        expect(at(0, 1)?.getAttribute("role")).toBe("columnheader");
        expect(at(1, 0)?.getAttribute("role")).toBe("rowheader");
        expect(at(1, 1)?.getAttribute("role")).toBe("gridcell");
        expect(at(1, 1)?.tagName).toBe("TD");
        expect(at(1, 0)?.tagName).toBe("TH");
    });

    it('writes boolean state present or absent, never "false"', async () => {
        const model = modelOf();
        await mountApp({ model });
        model.run("group.toggle", { axis: "rows", key: ["Dockside"] });
        await settle();
        for (const element of document.querySelectorAll("*")) {
            for (const { name, value } of element.attributes) {
                if (name.startsWith("data-"))
                    expect(value, name).not.toBe("false");
            }
        }
        expect(at(1, 0)?.getAttribute("data-collapsed")).toBe("");
        expect(at(1, 0)?.hasAttribute("data-expanded")).toBe(false);
    });

    it("sits on the app's own elements, its state through exportAs", async () => {
        const seen: FieldState[] = [];
        @Component({
            selector: "elements-app",
            changeDetection: ChangeDetectionStrategy.OnPush,
            imports: [PIVOT_TABLE],
            template: `<article [pivotTableRoot]="model()">
                <section pivotTableAreas>
                    <section pivotTableArea="rows">
                        <button *pivotTableAreaItem="let item" type="button" [pivotTableField]="item"
                            #f="pivotTableField" [attr.data-seen]="note(f.state())">{{ item }}</button>
                    </section>
                </section>
            </article>`,
        })
        class Elements {
            readonly model = input.required<Model>();
            note(state: FieldState): string {
                seen.push(state);
                return "";
            }
        }
        await mountApp({ model: modelOf() }, Elements);
        expect(parts("root")[0]?.tagName).toBe("ARTICLE");
        expect(parts("areas")[0]?.tagName).toBe("SECTION");
        expect(parts("area")[0]?.tagName).toBe("SECTION");
        expect(parts("field").map((field) => field.tagName)).toEqual([
            "BUTTON",
            "BUTTON",
        ]);
        expect(
            parts("field").map((field) => field.textContent?.trim()),
        ).toEqual(["branch", "genre"]);
        expect(seen[0]).toEqual({
            field: "branch",
            area: "rows",
            datatype: "string",
            filtered: false,
            dragging: false,
        });
    });

    it("gives a template reference variable the element, and with exportAs the directive", async () => {
        @Component({
            selector: "refs-app",
            changeDetection: ChangeDetectionStrategy.OnPush,
            imports: [PIVOT_TABLE],
            template: `<div [pivotTableRoot]="model()" #element #root="pivotTableRoot">
                <table pivotTableTable #table="pivotTableTable"></table>
            </div>`,
        })
        class Refs {
            readonly model = input.required<Model>();
            readonly element =
                viewChild.required<ElementRef<HTMLElement>>("element");
            readonly root = viewChild.required(PivotTableRoot);
            readonly table = viewChild.required(PivotTableTable);
        }
        const fixture = await mountApp({ model: modelOf() }, Refs);
        const app = fixture.componentInstance;
        expect(app.element().nativeElement).toBe(parts("root")[0]);
        expect(app.root().state()).toEqual({
            dragging: false,
            rowLayout: "compact",
        });
        expect(app.table().state()).toEqual({ rowLayout: "compact" });
    });

    it("keeps the app's attributes and listeners; an ancestor hears a key after the table took it", async () => {
        const onKeydown = vi.fn(
            (event: KeyboardEvent) => event.defaultPrevented,
        );
        const onClick = vi.fn();
        @Component({
            selector: "listeners-app",
            changeDetection: ChangeDetectionStrategy.OnPush,
            imports: [PIVOT_TABLE],
            template: `<div (keydown)="keydown($event)">
                <div [pivotTableRoot]="model()" data-testid="root">
                    <div pivotTableAreas>
                        <div pivotTableArea="rows" id="rows-area">
                            <div *pivotTableAreaItem="let item" [pivotTableField]="item" [title]="item" (click)="click()"></div>
                        </div>
                    </div>
                    <table pivotTableTable>
                        <thead pivotTableHead>
                            <tr *pivotTableCols="let rowIndex" [pivotTableRow]="rowIndex">
                                <ng-container *pivotTableRowCell="let cell">
                                    @if (cell.part === "header-cell") {
                                        <th [pivotTableHeaderCell]="cell" data-testid="h"></th>
                                    }
                                </ng-container>
                            </tr>
                        </thead>
                    </table>
                </div>
            </div>`,
        })
        class Listeners {
            readonly model = input.required<Model>();
            keydown(event: KeyboardEvent) {
                onKeydown(event);
            }
            click() {
                onClick();
            }
        }
        await mountApp({ model: modelOf() }, Listeners);
        expect(parts("root")[0]?.dataset.testid).toBe("root");
        expect(document.getElementById("rows-area")?.dataset.area).toBe("rows");
        fireEvent.click(document.querySelector('[title="genre"]') as Element);
        expect(onClick).toHaveBeenCalledTimes(1);
        const header = at(0, 1) as HTMLElement;
        expect(header.dataset.testid).toBe("h");
        header.focus();
        await settle();
        fireEvent.keyDown(header, { key: "ArrowRight" });
        await settle();
        // the engine took the key on the root before the app's ancestor heard it
        expect(onKeydown).toHaveReturnedWith(true);
        expect(document.activeElement).toBe(at(0, 2));
    });

    it("keeps the app's classes and styles", async () => {
        @Component({
            selector: "styled-app",
            changeDetection: ChangeDetectionStrategy.OnPush,
            imports: [PIVOT_TABLE],
            template: `<div [pivotTableRoot]="model()">
                <table pivotTableTable class="t" [style.color]="'red'">
                    <tbody pivotTableBody>
                        <tr *pivotTableRows="let row" [pivotTableRow]="row.rowIndex"
                            [class]="row.line.kind === 'total' ? 'total' : 'line'">
                            <ng-container *pivotTableRowCell="let cell">
                                @if (cell.part === "cell") {
                                    <td [pivotTableCell]="cell" style="opacity: 0.5"></td>
                                }
                            </ng-container>
                        </tr>
                    </tbody>
                </table>
            </div>`,
        })
        class Styled {
            readonly model = input.required<Model>();
        }
        await mountApp({ model: modelOf() }, Styled);
        expect(parts("table")[0]?.className).toBe("t");
        expect(parts("table")[0]?.style.color).toBe("red");
        const rows = parts("row");
        expect(rows.at(-1)?.className).toBe("total");
        expect(rows[0]?.className).toBe("line");
        expect(at(1, 1)?.style.opacity).toBe("0.5");
    });

    it("sets only structural style, which wins over the app's", async () => {
        @Component({
            selector: "structural-app",
            changeDetection: ChangeDetectionStrategy.OnPush,
            imports: [PIVOT_TABLE],
            template: `<div [pivotTableRoot]="model()">
                <div pivotTableAreas>
                    <div pivotTableArea="rows">
                        <div *pivotTableAreaItem="let item" [pivotTableField]="item" style="touch-action: auto; color: blue"></div>
                    </div>
                </div>
                <table pivotTableTable><thead pivotTableHead style="position: static"></thead></table>
            </div>`,
        })
        class Structural {
            readonly model = input.required<Model>();
        }
        const model = modelOf(
            {},
            {
                features: [
                    dragAndDrop(),
                    virtualization({
                        initialViewport: { width: 800, height: 400 },
                    }),
                ],
            },
        );
        await mountApp({ model }, Structural);
        const field = parts("field")[0] as HTMLElement;
        expect(field.style.touchAction).toBe("none");
        expect(field.style.color).toBe("blue");
        expect(parts("head")[0]?.style.position).toBe("sticky");
        // a field is a tab stop of its own with drag and drop
        expect(field.tabIndex).toBe(0);
    });

    it("is a new pivot table for a new model", async () => {
        const fixture = await mountApp({ model: modelOf() });
        expect(at(1, 0)?.textContent).toBe("Dockside");
        fixture.componentRef.setInput("model", modelOf({ rows: ["genre"] }));
        await settle();
        expect(at(1, 0)?.textContent).toBe("comics");
        expect(parts("field").map((field) => field.textContent)).toContain(
            "branch",
        );
    });

    it("throws a part used outside a root", async () => {
        @Component({
            selector: "outside-app",
            imports: [PIVOT_TABLE],
            template: `<table pivotTableTable></table>`,
        })
        class Outside {}
        await expect(mountApp({}, Outside)).rejects.toThrow(
            /\[pivotTableTable\] must be inside \[pivotTableRoot\]/,
        );
    });
});
