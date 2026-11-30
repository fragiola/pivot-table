// @vitest-environment jsdom
// The engine (D6): one tab stop with a roving focus over the headers and cells, the keyboard of
// both row layouts across spans, focus kept across a collapse, a filter and a field move, and the
// commits announced as data. The bare fixture: no feature installed.
import { afterEach, describe, expect, it } from "vitest";
import {
    type Announcement,
    createPivotTableEngine,
    type PivotTableDocumentJson,
} from "../../src/index";
import { modelOf } from "../fixture";
import { render } from "./render";

const sumCrates = [{ id: "s", aggregator: "sum", fields: ["crates"] }];
const nested: Partial<PivotTableDocumentJson> = {
    rows: ["orchard", "fruit"],
    cols: ["season"],
    values: sumCrates,
};

let views: ReturnType<typeof render>[] = [];
afterEach(() => {
    for (const view of views) view.destroy();
    views = [];
});

/** A model, its engine and the table rendered, focus on a stop. */
function setup(
    json: Partial<PivotTableDocumentJson> = nested,
    options: { pageSize?: number } = {},
) {
    const model = modelOf(json);
    const engine = createPivotTableEngine(model, options);
    const view = render(engine);
    views.push(view);
    const heard: Announcement[] = [];
    engine.subscribe((a) => heard.push(a));
    const focus = (rowIndex: number, colIndex: number) =>
        view.at(rowIndex, colIndex)?.focus();
    /** presses keys one by one, returning the focus after each */
    const walk = (...keys: (string | [string, KeyboardEventInit])[]) =>
        keys.map((key) => {
            const [name, init] = Array.isArray(key) ? key : [key, {}];
            view.press(name, init);
            return view.focused();
        });
    return { model, engine, view, heard, focus, walk };
}

describe("the engine's surface", () => {
    it("is the five verbs, the announcements and the adapter's calls", () => {
        const engine = createPivotTableEngine(modelOf(nested));
        expect(Object.keys(engine).sort()).toEqual(
            ["adapter", "can", "check", "get", "is", "run", "subscribe"].sort(),
        );
        expect(Object.keys(engine.adapter).sort()).toEqual(
            ["attach", "flush", "model", "setOptions", "subscribe"].sort(),
        );
        expect(Object.isFrozen(engine)).toBe(true);
    });

    it("gives the model's attributes before it is attached (a server render)", () => {
        const model = modelOf(nested);
        const engine = createPivotTableEngine(model);
        expect(engine.get("row-attributes-by", { rowIndex: 1 })).toEqual(
            model.get("row-attributes-by", { rowIndex: 1 }),
        );
        expect(
            engine.get("header-attributes-by", { axis: "cols", index: 0 }),
        ).toMatchObject({ tabindex: 0 });
    });
});

describe("the tab stop", () => {
    it("is one stop, the first header by default, and follows the focus", () => {
        const { engine, view, focus } = setup();
        const stops = view.root.querySelectorAll('[tabindex="0"]');
        expect(stops).toHaveLength(1);
        expect(stops[0]?.getAttribute("data-col-index")).toBe("1");
        expect(engine.get("active")).toEqual({ rowIndex: 0, colIndex: 1 });
        focus(3, 2);
        expect(engine.get("active")).toEqual({ rowIndex: 3, colIndex: 2 });
        expect(view.at(3, 2)?.getAttribute("tabindex")).toBe("0");
        expect(view.at(3, 2)?.hasAttribute("data-focused")).toBe(true);
        expect(view.root.querySelectorAll('[tabindex="0"]')).toHaveLength(1);
    });

    it("moves by the engine's focus action, refusing a place with no stop", () => {
        const { engine, view } = setup();
        expect(engine.run("focus", { rowIndex: 2, colIndex: 3 }).ok).toBe(true);
        expect(view.focused()).toEqual([2, 3]);
        expect(engine.can("focus", { rowIndex: 0, colIndex: 0 })).toBe(false);
        expect(engine.check("focus", { rowIndex: 99, colIndex: 0 })).toEqual({
            ok: false,
            error: { code: "not_found", message: "no stop at that position" },
        });
    });

    it("refuses a feature's action without the feature, naming it", () => {
        const { engine } = setup();
        const run = engine.run as (key: string, payload?: unknown) => unknown;
        expect(run("grab", { field: "fruit" })).toEqual({
            ok: false,
            error: {
                code: "not_found",
                message: '"grab" requires the dragAndDrop() feature',
            },
        });
        expect(run("nope")).toMatchObject({ error: { code: "not_found" } });
        const get = engine.get as (key: string) => unknown;
        expect(get("drag")).toBe(undefined);
        expect(get("virtual-window")).toBe(undefined);
    });
});

describe("the keyboard of a compact table (a treegrid)", () => {
    it("moves with the arrows, Home and End, Ctrl+Home and Ctrl+End", () => {
        const { focus, walk } = setup();
        focus(2, 1);
        expect(
            walk(
                "ArrowRight",
                "ArrowRight",
                "ArrowRight",
                "ArrowDown",
                "ArrowUp",
                "ArrowUp",
                "Home",
                "End",
                ["Home", { ctrlKey: true }],
                ["End", { ctrlKey: true }],
                "ArrowDown",
            ),
        ).toEqual([
            [2, 2],
            [2, 3],
            [2, 3],
            [3, 3],
            [2, 3],
            [1, 3],
            [1, 0],
            [1, 3],
            [0, 1],
            [9, 3],
            [9, 3],
        ]);
    });

    it("skips the corner: Left from the first column header stays, Up from a row header stops", () => {
        const { focus, walk } = setup();
        focus(0, 1);
        expect(walk("ArrowLeft")).toEqual([[0, 1]]);
        focus(1, 0);
        expect(walk("ArrowUp")).toEqual([[1, 0]]);
    });

    it("moves a page of rows with PageUp and PageDown", () => {
        const { focus, walk } = setup(nested, { pageSize: 3 });
        focus(1, 2);
        expect(walk("PageDown", "PageDown", "PageDown", "PageUp")).toEqual([
            [4, 2],
            [7, 2],
            [9, 2],
            [6, 2],
        ]);
    });

    it("takes a new page size in place", () => {
        const { engine, focus, walk } = setup(nested, { pageSize: 3 });
        focus(1, 2);
        expect(walk("PageDown")).toEqual([[4, 2]]);
        engine.adapter.setOptions({ pageSize: 5 });
        expect(walk("PageDown")).toEqual([[9, 2]]);
        engine.adapter.setOptions({});
        expect(walk("PageUp")).toEqual([[0, 2]]); // the default 10, to the head
    });

    it("collapses with Left, goes to the parent, expands with Right and goes in", () => {
        const { model, focus, walk } = setup();
        focus(3, 0); // North / pear
        expect(walk("ArrowLeft")).toEqual([[1, 0]]); // to North
        expect(walk("ArrowLeft")).toEqual([[1, 0]]); // collapses it
        expect(
            model.is("group-collapsed", { axis: "rows", key: ["North"] }),
        ).toBe(true);
        expect(walk("ArrowRight")).toEqual([[1, 0]]); // expands it
        expect(
            model.is("group-collapsed", { axis: "rows", key: ["North"] }),
        ).toBe(false);
        expect(walk("ArrowRight", "ArrowRight")).toEqual([
            [2, 0], // into its first child
            [2, 1], // a leaf: into its cells
        ]);
    });

    it("swaps Left and Right in a right-to-left table: each moves and toggles the way it points", () => {
        const { model, view, focus, walk } = setup();
        view.root.setAttribute("dir", "rtl");
        focus(2, 1);
        expect(walk("ArrowLeft", "ArrowRight")).toEqual([
            [2, 2], // Left goes on to the next column, which lies to the left
            [2, 1],
        ]);
        focus(3, 0); // North / pear
        expect(walk("ArrowRight", "ArrowRight")).toEqual([
            [1, 0], // to North
            [1, 0], // collapses it
        ]);
        expect(
            model.is("group-collapsed", { axis: "rows", key: ["North"] }),
        ).toBe(true);
        expect(walk("ArrowLeft", "ArrowLeft")).toEqual([
            [1, 0], // expands it
            [2, 0], // into its first child
        ]);
    });

    it("toggles a group header with Enter and Space, rows and columns", () => {
        const { model, focus, walk } = setup({
            rows: ["orchard", "fruit"],
            cols: ["season", "grade"],
            values: sumCrates,
        });
        focus(2, 0); // two head rows: North is on row 2
        walk("Enter");
        expect(
            model.is("group-collapsed", { axis: "rows", key: ["North"] }),
        ).toBe(true);
        walk(" ");
        expect(
            model.is("group-collapsed", { axis: "rows", key: ["North"] }),
        ).toBe(false);
        focus(0, 1); // the 2024 column group
        walk("Enter");
        expect(model.is("group-collapsed", { axis: "cols", key: [2024] })).toBe(
            true,
        );
    });

    it("leaves a key on an app control inside a stop to the control", () => {
        const { model, view, focus } = setup();
        focus(1, 0);
        const button = view.root.ownerDocument.createElement("button");
        view.at(1, 0)?.append(button);
        button.focus();
        const event = view.press("Enter");
        expect(event.defaultPrevented).toBe(false);
        expect(model.get("pivot-table-json").collapsed.rows).toEqual([]);
    });
});

describe("the keyboard of a tabular table (a grid) and spans", () => {
    const tabular = { ...nested, rowLayout: "tabular" as const };

    it("is one stop per spanned header, moving out keeps the row it came from", () => {
        const { focus, walk } = setup(tabular);
        focus(3, 1); // North / plum
        expect(
            walk(
                "ArrowLeft", // North, spanning rows 1-4
                "ArrowRight", // back to plum: the row the focus came from
                "ArrowLeft",
                "ArrowDown", // past the span: South
                "ArrowRight", // South / apple
            ),
        ).toEqual([
            [1, 0],
            [3, 1],
            [1, 0],
            [5, 0],
            [5, 1],
        ]);
    });

    it("moves across column spans keeping the column it came from", () => {
        const { focus, walk } = setup({
            rows: ["orchard"],
            cols: ["season", "fruit"],
            values: sumCrates,
        });
        focus(1, 3); // the 2024 / plum column header... a leaf on level 1
        expect(walk("ArrowUp", "ArrowDown", "ArrowRight")).toEqual([
            [0, 1], // 2024 spans columns 1-4
            [1, 3], // back to the column it came from
            [1, 4], // 2024's subtotal
        ]);
    });

    it("Left and Right never collapse a tabular group: they move", () => {
        const { model, focus, walk } = setup(tabular);
        focus(1, 0);
        expect(walk("ArrowLeft", "ArrowRight")).toEqual([
            [1, 0],
            [1, 1],
        ]);
        expect(model.get("pivot-table-json").collapsed.rows).toEqual([]);
    });
});

describe("focus kept across commits", () => {
    it("after a collapse, on the collapsed group", () => {
        const { model, view, focus } = setup({
            ...nested,
            rowLayout: "tabular",
        });
        focus(3, 2); // North / plum, 2025
        model.run("group.toggle", { axis: "rows", key: ["North"] });
        // North is one line now: the focus is on its cell in the same column
        expect(view.focused()).toEqual([1, 2]);
    });

    it("after a filter that removes its line, on its closest ancestor", () => {
        const { model, view, focus } = setup();
        focus(4, 2); // North / plum
        model.run("filter.set", { field: "fruit", exclude: ["plum"] });
        expect(view.focused()).toEqual([1, 2]); // North
    });

    it("after a field move, on the line of the same key", () => {
        const { model, view, focus } = setup();
        focus(6, 3); // South / apple, total column
        model.run("field.move", { field: "fruit", to: { area: "unused" } });
        expect(view.focused()).toEqual([2, 3]); // South
        model.run("field.move", { field: "orchard", to: { area: "cols" } });
        // no row field: the only row line, in the total column still
        expect(view.focused()).toEqual([2, 7]);
    });

    it("leaves the focus where it is when it was outside the table", () => {
        const { model, view } = setup();
        const outside = view.root.ownerDocument.createElement("input");
        view.root.ownerDocument.body.append(outside);
        outside.focus();
        model.run("group.toggle", { axis: "rows", key: ["North"] });
        expect(view.root.ownerDocument.activeElement).toBe(outside);
        outside.remove();
    });
});

describe("announcements", () => {
    it("tell each commit as data, never with text", () => {
        const { model, focus, walk, heard } = setup();
        focus(1, 0);
        walk("Enter");
        model.run("field.move", { field: "grade", to: { area: "cols" } });
        model.run("filter.set", { field: "fruit", exclude: ["pear"] });
        expect(heard).toEqual([
            {
                kind: "group.toggle",
                axis: "rows",
                key: ["North"],
                collapsed: true,
            },
            { kind: "field.move", field: "grade" },
            { kind: "filter.set", field: "fruit" },
        ]);
    });

    it("stop with the detach", () => {
        const { model, view, heard } = setup();
        view.destroy();
        views = [];
        model.run("layout.set", { rowLayout: "tabular" });
        expect(heard).toEqual([]);
    });
});
