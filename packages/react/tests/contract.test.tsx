// The primitive contract (`guidelines/components/primitives.md`): `render` (an element or a
// function with the state), `ref` as a plain prop merged with the primitive's own, arbitrary props
// forwarded and handlers composed, `className` and `style` as a value or a function of the state,
// structural style only and winning over the app's, `data-*` booleans present or absent, a part
// attribute on every element, the roles of D6, and no text or class name of the package's own.
import { act, fireEvent, render } from "@testing-library/react";
import * as React from "react";
import { describe, expect, it, vi } from "vitest";
import { dragAndDrop } from "../src/drag-and-drop";
import { type GridCell, PivotTable } from "../src/index";
import { virtualization } from "../src/virtualization";
import { App, at, modelOf, parts } from "./pivot-table";

/** A table whose parts get no content: what the package renders of its own. */
function Bare(props: { model: ReturnType<typeof modelOf> }) {
    const cell = (each: GridCell) =>
        each.part === "corner" ? (
            <PivotTable.Corner />
        ) : each.part === "header-cell" ? (
            <PivotTable.HeaderCell cell={each} />
        ) : (
            <PivotTable.Cell cell={each} />
        );
    return (
        <PivotTable.Root model={props.model}>
            <PivotTable.Areas>
                <PivotTable.Area area="rows">
                    {(name) => <PivotTable.Field field={name} />}
                </PivotTable.Area>
                <PivotTable.Area area="values">
                    {(id) => <PivotTable.Value valueId={id} />}
                </PivotTable.Area>
            </PivotTable.Areas>
            <PivotTable.Table>
                <PivotTable.Head>
                    <PivotTable.Cols>
                        {(rowIndex) => (
                            <PivotTable.Row rowIndex={rowIndex}>
                                {cell}
                            </PivotTable.Row>
                        )}
                    </PivotTable.Cols>
                </PivotTable.Head>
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
        </PivotTable.Root>
    );
}

describe("the primitive contract", () => {
    it("puts a part attribute on every element, and no text or class name of its own", () => {
        const { container } = render(<Bare model={modelOf()} />);
        const elements = [...container.querySelectorAll("*")];
        expect(elements.length).toBeGreaterThan(40);
        for (const element of elements) {
            expect(
                element.getAttribute("data-pivot-table-part"),
                element.outerHTML,
            ).toBeTruthy();
            expect(element.getAttribute("class")).toBe(null);
            expect(element.getAttribute("aria-label")).toBe(null);
        }
        expect(container.textContent).toBe("");
    });

    it("gives the roles of D6: a treegrid of rows, row headers, column headers and grid cells", () => {
        render(<App model={modelOf()} />);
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

    it('writes boolean state present or absent, never "false"', () => {
        const model = modelOf();
        const { container } = render(<App model={model} />);
        act(() => {
            model.run("group.toggle", { axis: "rows", key: ["Dockside"] });
        });
        for (const element of container.querySelectorAll("*")) {
            for (const { name, value } of element.attributes) {
                if (name.startsWith("data-"))
                    expect(value, name).not.toBe("false");
            }
        }
        expect(at(1, 0)?.getAttribute("data-collapsed")).toBe("");
        expect(at(1, 0)?.hasAttribute("data-expanded")).toBe(false);
    });

    it("replaces the element with render, an element or a function of the state", () => {
        const seen: unknown[] = [];
        render(
            <PivotTable.Root model={modelOf()}>
                <PivotTable.Areas render={<section />}>
                    <PivotTable.Area area="rows">
                        {(name) => (
                            <PivotTable.Field
                                field={name}
                                render={(props, state) => {
                                    seen.push(state);
                                    return <button type="button" {...props} />;
                                }}
                            />
                        )}
                    </PivotTable.Area>
                </PivotTable.Areas>
            </PivotTable.Root>,
        );
        expect(parts("areas")[0]?.tagName).toBe("SECTION");
        expect(parts("field").map((field) => field.tagName)).toEqual([
            "BUTTON",
            "BUTTON",
        ]);
        expect(seen[0]).toEqual({
            field: "branch",
            area: "rows",
            datatype: "string",
            filtered: false,
            dragging: false,
        });
    });

    it("takes ref as a plain prop, merged with the primitive's own", () => {
        const root = React.createRef<HTMLElement>();
        const cell = React.createRef<HTMLElement>();
        let callback: HTMLElement | null = null;
        const model = modelOf();
        render(
            <PivotTable.Root model={model} ref={root}>
                <PivotTable.Table>
                    <PivotTable.Body>
                        <PivotTable.Rows>
                            {(row) => (
                                <PivotTable.Row
                                    rowIndex={row.rowIndex}
                                    ref={(element) => {
                                        if (row.rowIndex === 1)
                                            callback = element;
                                    }}
                                >
                                    {(each) =>
                                        each.part === "cell" &&
                                        each.rowIndex === 1 &&
                                        each.col === 0 ? (
                                            <PivotTable.Cell
                                                cell={each}
                                                ref={cell}
                                            />
                                        ) : null
                                    }
                                </PivotTable.Row>
                            )}
                        </PivotTable.Rows>
                    </PivotTable.Body>
                </PivotTable.Table>
            </PivotTable.Root>,
        );
        expect(root.current?.dataset.pivotTablePart).toBe("root");
        expect(cell.current?.dataset.pivotTablePart).toBe("cell");
        expect((callback as HTMLElement | null)?.dataset.rowIndex).toBe("1");
        // the root's own ref attached the engine: the keyboard works through it
        act(() => cell.current?.focus());
        expect(cell.current?.getAttribute("data-focused")).toBe("");
    });

    it("forwards other props and composes the handlers, the primitive's first", () => {
        const onKeyDown = vi.fn(
            (event: React.KeyboardEvent) => event.defaultPrevented,
        );
        const onClick = vi.fn();
        render(
            <PivotTable.Root
                model={modelOf()}
                data-testid="root"
                onKeyDown={onKeyDown}
            >
                <PivotTable.Areas>
                    <PivotTable.Area area="rows" id="rows-area">
                        {(name) => (
                            <PivotTable.Field
                                field={name}
                                title={name}
                                onClick={onClick}
                            />
                        )}
                    </PivotTable.Area>
                </PivotTable.Areas>
                <PivotTable.Table>
                    <PivotTable.Head>
                        <PivotTable.Cols>
                            {(rowIndex) => (
                                <PivotTable.Row rowIndex={rowIndex}>
                                    {(each) =>
                                        each.part === "header-cell" ? (
                                            <PivotTable.HeaderCell
                                                cell={each}
                                                data-testid="h"
                                            />
                                        ) : null
                                    }
                                </PivotTable.Row>
                            )}
                        </PivotTable.Cols>
                    </PivotTable.Head>
                </PivotTable.Table>
            </PivotTable.Root>,
        );
        expect(parts("root")[0]?.dataset.testid).toBe("root");
        expect(document.getElementById("rows-area")?.dataset.area).toBe("rows");
        fireEvent.click(document.querySelector('[title="genre"]') as Element);
        expect(onClick).toHaveBeenCalledTimes(1);
        const header = at(0, 1) as HTMLElement;
        act(() => header.focus());
        fireEvent.keyDown(header, { key: "ArrowRight" });
        // the engine took the key on the root before the app's handler heard it
        expect(onKeyDown).toHaveReturnedWith(true);
        expect(document.activeElement).toBe(at(0, 2));
    });

    it("takes className and style as values or functions of the state", () => {
        const model = modelOf();
        render(
            <PivotTable.Root model={model}>
                <PivotTable.Table className="t" style={{ color: "red" }}>
                    <PivotTable.Body>
                        <PivotTable.Rows>
                            {(row) => (
                                <PivotTable.Row
                                    rowIndex={row.rowIndex}
                                    className={(state) =>
                                        state.total ? "total" : "line"
                                    }
                                >
                                    {(each) =>
                                        each.part === "cell" ? (
                                            <PivotTable.Cell
                                                cell={each}
                                                style={(state) => ({
                                                    opacity: state.subtotal
                                                        ? 0.5
                                                        : 1,
                                                })}
                                            />
                                        ) : null
                                    }
                                </PivotTable.Row>
                            )}
                        </PivotTable.Rows>
                    </PivotTable.Body>
                </PivotTable.Table>
            </PivotTable.Root>,
        );
        expect(parts("table")[0]?.className).toBe("t");
        expect(parts("table")[0]?.style.color).toBe("red");
        const rows = parts("row");
        expect(rows.at(-1)?.className).toBe("total");
        expect(rows[0]?.className).toBe("line");
        expect(at(1, 1)?.style.opacity).toBe("0.5");
        expect(at(2, 1)?.style.opacity).toBe("1");
    });

    it("sets only structural style, which wins over the app's", () => {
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
        render(
            <PivotTable.Root model={model}>
                <PivotTable.Areas>
                    <PivotTable.Area area="rows">
                        {(name) => (
                            <PivotTable.Field
                                field={name}
                                style={{ touchAction: "auto", color: "blue" }}
                            />
                        )}
                    </PivotTable.Area>
                </PivotTable.Areas>
                <PivotTable.Table>
                    <PivotTable.Head style={{ position: "static" }} />
                </PivotTable.Table>
            </PivotTable.Root>,
        );
        const field = parts("field")[0] as HTMLElement;
        expect(field.style.touchAction).toBe("none");
        expect(field.style.color).toBe("blue");
        expect(parts("head")[0]?.style.position).toBe("sticky");
        // a field is a tab stop of its own with drag and drop
        expect(field.tabIndex).toBe(0);
    });
});
