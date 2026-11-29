// The part hooks of the controls (a filter menu, a value's aggregator and fields, an order button)
// on the app's own elements, the root's controlled and uncontrolled props mapped onto commands
// (`config` with `document.set`, `records` with `records.set`), the announcements, and the refs.
import { act, fireEvent, render, screen } from "@testing-library/react";
import * as React from "react";
import { describe, expect, it, vi } from "vitest";
import {
    type Announcement,
    createPivotTableRef,
    PivotTable,
    type PivotTableDocument,
    type PivotTableDocumentJson,
    type PivotTableModel,
    type PivotTableRef,
    useField,
    useFieldFilter,
    useOrderControl,
    usePivotTable,
    usePivotTableRef,
    useValueControls,
} from "../src/index";
import { App, at, bodyText, DOCUMENT, LOANS, modelOf } from "./pivot-table";

function RecordsHost() {
    const [records, setRecords] = React.useState<readonly object[]>(LOANS);
    return (
        <>
            <button type="button" onClick={() => setRecords(LOANS.slice(0, 2))}>
                Fewer
            </button>
            <App defaultConfig={DOCUMENT} records={records} />
        </>
    );
}

function ControlledHost(props: {
    changes: PivotTableDocument[];
    table: PivotTableRef;
}) {
    const { changes, table: ref } = props;
    const [config, setConfig] = React.useState<
        PivotTableDocumentJson | PivotTableDocument
    >(DOCUMENT);
    return (
        <>
            <button
                type="button"
                onClick={() => setConfig({ ...DOCUMENT, rows: ["genre"] })}
            >
                Genres
            </button>
            <App
                config={config}
                records={LOANS}
                pivotTableRef={ref}
                onConfigChange={(next) => {
                    changes.push(next);
                    setConfig(next);
                }}
            />
        </>
    );
}

function StubbornHost(props: { table: PivotTableRef }) {
    const ref = props.table;
    const [, rerender] = React.useState(0);
    return (
        <>
            <button type="button" onClick={() => rerender((n) => n + 1)}>
                Render
            </button>
            <App config={DOCUMENT} records={LOANS} pivotTableRef={ref} />
        </>
    );
}

function RefHost(props: {
    show: boolean;
    model: PivotTableModel;
    seen: (string | null)[];
}) {
    const { model, seen } = props;
    const table = usePivotTableRef();
    seen.push(table.current ? "attached" : null);
    return props.show ? <App model={model} pivotTableRef={table} /> : null;
}

/** The engine `Chip` saw. */
let engine: unknown;
function Menu() {
    const { state, toggle, only, clear, setSearch } = useFieldFilter("genre");
    return (
        <div>
            <input
                aria-label="Search"
                value={state.search}
                onChange={(event) => setSearch(event.target.value)}
            />
            <output aria-label="Filtered">{String(state.filtered)}</output>
            {state.values.map(({ value, count, included }) => (
                <label key={String(value)}>
                    <input
                        type="checkbox"
                        checked={included}
                        onChange={() => toggle(value)}
                    />
                    {`${value} (${count})`}
                    <button
                        type="button"
                        onClick={() => only(value)}
                    >{`only ${value}`}</button>
                </label>
            ))}
            <button type="button" onClick={clear}>
                All
            </button>
        </div>
    );
}

function Controls(props: { valueId: string }) {
    const { state, setAggregator, setFields, remove } = useValueControls(
        props.valueId,
    );
    if (!state.value) return null;
    return (
        <div>
            <select
                aria-label="Aggregator"
                value={state.value.aggregator}
                onChange={(event) => setAggregator(event.target.value)}
            >
                {state.aggregators.map((each) => (
                    <option key={each.id}>{each.id}</option>
                ))}
            </select>
            {state.aggregator?.inputs === 1 && (
                <select
                    aria-label="Field"
                    value={state.value.fields[0]}
                    onChange={(event) => setFields([event.target.value])}
                >
                    {state.fields.map((each) => (
                        <option key={each.name}>{each.name}</option>
                    ))}
                </select>
            )}
            <button type="button" onClick={remove}>
                Remove
            </button>
        </div>
    );
}

function Sort(props: { valueId?: string; label: string }) {
    const { state, toggle } = useOrderControl("rows", {
        valueId: props.valueId,
    });
    return (
        <button type="button" aria-pressed={state.active} onClick={toggle}>
            {`${props.label} ${state.direction ?? ""}`}
        </button>
    );
}

function Chip() {
    const { state, props } = useField("genre");
    engine = usePivotTable().engine;
    return (
        <span
            {...props}
        >{`${state.field} in ${state.area}${state.filtered ? " filtered" : ""}`}</span>
    );
}

describe("useFieldFilter", () => {
    it("lists the values with their counts, toggles one, keeps one only, searches and clears", () => {
        const model = modelOf();
        render(
            <App model={model}>
                <Menu />
            </App>,
        );
        expect(
            screen
                .getAllByRole("checkbox")
                .map(
                    (box) =>
                        box.parentElement?.firstChild?.nextSibling?.textContent,
                ),
        ).toEqual(["comics (3)", "poetry (3)", "science (4)", "travel (4)"]);
        fireEvent.click(screen.getByRole("checkbox", { name: /poetry/ }));
        expect(model.get("pivot-table-json").filters).toEqual({
            genre: { exclude: ["poetry"] },
        });
        expect(screen.getByLabelText("Filtered").textContent).toBe("true");
        expect(
            (
                screen.getByRole("checkbox", {
                    name: /poetry/,
                }) as HTMLInputElement
            ).checked,
        ).toBe(false);
        // the table follows: Dockside has no poetry row any more
        expect(bodyText().map((row) => row[0])).not.toContain("poetry");
        fireEvent.click(screen.getByText("only travel"));
        expect(model.get("pivot-table-json").filters).toEqual({
            genre: { include: ["travel"] },
        });
        fireEvent.change(screen.getByLabelText("Search"), {
            target: { value: "CI" },
        });
        expect(screen.getAllByRole("checkbox")).toHaveLength(1);
        fireEvent.click(screen.getByText("All"));
        expect(model.get("pivot-table-json").filters).toEqual({});
        expect(screen.getByLabelText("Filtered").textContent).toBe("false");
    });
});

describe("useValueControls", () => {
    it("picks the aggregator and its fields, and removes the value", () => {
        const model = modelOf();
        render(
            <App model={model}>
                <Controls valueId="n" />
            </App>,
        );
        expect(at(1, 1)?.textContent).toBe("13");
        fireEvent.change(screen.getByLabelText("Aggregator"), {
            target: { value: "max" },
        });
        expect(at(1, 1)?.textContent).toBe("9");
        fireEvent.change(screen.getByLabelText("Field"), {
            target: { value: "year" },
        });
        expect(model.get("pivot-table-json").values[0]?.fields).toEqual([
            "year",
        ]);
        fireEvent.change(screen.getByLabelText("Aggregator"), {
            target: { value: "count" },
        });
        expect(screen.queryByLabelText("Field")).toBe(null);
        expect(at(1, 1)?.textContent).toBe("2");
        fireEvent.click(screen.getByText("Remove"));
        expect(model.get("pivot-table-json").values).toEqual([]);
    });
});

describe("useOrderControl", () => {
    it("orders an axis by key or by a value's totals, toggling the direction", () => {
        const model = modelOf({ rows: ["branch"] });
        render(
            <App model={model}>
                <Sort label="key" />
                <Sort label="value" valueId="n" />
            </App>,
        );
        const branches = () => bodyText().map((row) => row[0]);
        expect(branches()).toEqual([
            "Dockside",
            "Hillcrest",
            "Millbrook",
            "Total",
        ]);
        expect(screen.getByText("key asc").getAttribute("aria-pressed")).toBe(
            "true",
        );
        fireEvent.click(screen.getByText("value"));
        expect(branches()).toEqual([
            "Dockside",
            "Millbrook",
            "Hillcrest",
            "Total",
        ]);
        fireEvent.click(screen.getByText("value asc"));
        expect(branches()).toEqual([
            "Hillcrest",
            "Millbrook",
            "Dockside",
            "Total",
        ]);
        fireEvent.click(screen.getByText("key"));
        expect(model.get("pivot-table-json").order.rows).toEqual({
            by: "key",
            direction: "asc",
        });
        fireEvent.click(screen.getByText("key asc"));
        expect(branches()).toEqual([
            "Millbrook",
            "Hillcrest",
            "Dockside",
            "Total",
        ]);
    });
});

describe("useField and usePivotTable", () => {
    it("wire a field on the app's own element, and give the model and the engine", () => {
        const model = modelOf();
        render(
            <PivotTable.Root model={model}>
                <Chip />
            </PivotTable.Root>,
        );
        const chip = document.querySelector(
            '[data-field="genre"]',
        ) as HTMLElement;
        expect(chip.dataset.pivotTablePart).toBe("field");
        expect(chip.textContent).toBe("genre in rows");
        act(() => {
            model.run("filter.only", { field: "genre", value: "poetry" });
        });
        expect(chip.textContent).toBe("genre in rows filtered");
        expect(chip.hasAttribute("data-filtered")).toBe(true);
        expect((engine as { adapter: { model: unknown } }).adapter.model).toBe(
            model,
        );
    });
});

describe("the root's own model", () => {
    it("is made from defaultConfig and records, and takes new records with records.set", () => {
        render(<RecordsHost />);
        expect(bodyText().at(-1)).toEqual(["Total", "41", "45", "86"]);
        fireEvent.click(screen.getByText("Fewer"));
        expect(bodyText().at(-1)).toEqual(["Total", "4", "6", "10"]);
    });

    it("is controlled by config: every change goes to onConfigChange, the app's document is applied", () => {
        const changes: PivotTableDocument[] = [];
        const ref = createPivotTableRef();
        render(<ControlledHost changes={changes} table={ref} />);
        const model = ref.current?.model;
        if (!model) throw new Error("the ref is attached");
        fireEvent.click(screen.getByText("Genres"));
        expect(model.get("pivot-table-json").rows).toEqual(["genre"]);
        // the app's own change is not echoed back
        expect(changes).toEqual([]);
        act(() => {
            model.run("layout.set", { rowLayout: "tabular" });
        });
        expect(changes.map((each) => each.rowLayout)).toEqual(["tabular"]);
        expect(document.querySelector("table")?.getAttribute("role")).toBe(
            "grid",
        );
    });

    it("puts back the app's document when it does not take a change", () => {
        const ref = createPivotTableRef();
        render(<StubbornHost table={ref} />);
        act(() => {
            ref.current?.model.run("layout.set", { rowLayout: "tabular" });
        });
        fireEvent.click(screen.getByText("Render"));
        expect(ref.current?.model.get("pivot-table-json").rowLayout).toBe(
            "compact",
        );
    });
});

describe("announcements and refs", () => {
    it("tells onAnnounce what the engine announces", () => {
        const heard: Announcement[] = [];
        const model = modelOf();
        render(<App model={model} onAnnounce={(each) => heard.push(each)} />);
        act(() => {
            model.run("group.toggle", { axis: "rows", key: ["Hillcrest"] });
        });
        expect(heard).toEqual([
            {
                kind: "group.toggle",
                axis: "rows",
                key: ["Hillcrest"],
                collapsed: true,
            },
        ]);
    });

    it("attaches a ref while the root is mounted, and re-renders its holder", () => {
        const seen: (string | null)[] = [];
        const model = modelOf();
        const { rerender } = render(<RefHost show model={model} seen={seen} />);
        expect(seen.at(-1)).toBe("attached");
        rerender(<RefHost show={false} model={model} seen={seen} />);
        expect(seen.at(-1)).toBe(null);
    });

    it("throws a part used outside a root", () => {
        const spy = vi.spyOn(console, "error").mockImplementation(() => {});
        expect(() => render(<PivotTable.Table />)).toThrow(
            /inside PivotTable.Root/,
        );
        spy.mockRestore();
    });
});
