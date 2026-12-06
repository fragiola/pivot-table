// The model's reads (D8): drill-down, scales, field values, fields, questions, the catalogue and
// the table as JSON.
import { describe, expect, it } from "vitest";
import { createPivotTableModel, type Scalar } from "../../src/index";
import { modelOf, type Picking } from "../fixture";

const sumCrates = [{ id: "s", aggregator: "sum", fields: ["crates"] }];

describe("reads", () => {
    it("drills down: a cell's records and the criteria that select them", () => {
        const model = modelOf({
            rows: ["orchard"],
            cols: ["fruit"],
            values: sumCrates,
            filters: { season: { exclude: [2024] } },
        });
        expect(
            model
                .get("cell-records-by", { rowKey: ["South"], colKey: ["pear"] })
                .map((r) => (r as Picking).crates),
        ).toEqual([9, 3]);
        expect(
            model.get("cell-records-by", { rowKey: [], colKey: [] }),
        ).toHaveLength(7);
        expect(
            model.get("cell-records-by", { rowKey: ["East"], colKey: [] }),
        ).toEqual([]);
        expect(
            model.get("cell-filter-by", {
                rowKey: ["South"],
                colKey: ["pear"],
            }),
        ).toEqual({
            orchard: "South",
            fruit: "pear",
        });
        expect(
            model.get("cell-filter-by", { rowKey: ["a", "b"], colKey: [] }),
        ).toBe(undefined);
    });

    it("gives a value's scale over the leaf cells, a row's or a column's", () => {
        const model = modelOf({
            rows: ["orchard"],
            cols: ["fruit"],
            values: sumCrates,
        });
        expect(
            model.get("value-scale-by", { valueId: "s", scope: "all" }),
        ).toEqual({ min: 8, max: 34 });
        expect(
            model.get("value-scale-by", {
                valueId: "s",
                scope: "row",
                key: ["North"],
            }),
        ).toEqual({
            min: 8,
            max: 24,
        });
        expect(
            model.get("value-scale-by", {
                valueId: "s",
                scope: "col",
                key: ["plum"],
            }),
        ).toEqual({
            min: 8,
            max: 12,
        });
        expect(
            model.get("value-scale-by", { valueId: "x", scope: "all" }),
        ).toEqual({ min: null, max: null });
        expect(
            model.get("value-scale-by", { valueId: "s", scope: "all" }),
        ).toBe(model.get("value-scale-by", { valueId: "s", scope: "all" }));
    });

    it("keeps a value's scale over every leaf when a group collapses", () => {
        const model = modelOf({
            rows: ["orchard", "fruit"],
            cols: ["season"],
            values: sumCrates,
        });
        const all = { valueId: "s", scope: "all" } as const;
        const col = { valueId: "s", scope: "col", key: [2024] } as const;
        expect(model.get("value-scale-by", all)).toEqual({ min: 4, max: 22 });
        expect(model.get("value-scale-by", col)).toEqual({ min: 5, max: 22 });
        const expanded = model.get("value-scale-by", all);
        // South holds the 22: collapsed, it hides that leaf, the scale stays
        model.run("group.set-collapsed", {
            axis: "rows",
            key: ["South"],
            collapsed: true,
        });
        expect(model.get("value-scale-by", all)).toBe(expanded);
        expect(model.get("value-scale-by", col)).toEqual({ min: 5, max: 22 });
        model.run("groups.collapse-all", { axis: "rows" });
        expect(model.get("value-scale-by", all)).toEqual({ min: 4, max: 22 });
        // a group key is no leaf: its row has no scale of its own
        expect(
            model.get("value-scale-by", {
                valueId: "s",
                scope: "row",
                key: ["South"],
            }),
        ).toEqual({ min: null, max: null });
    });

    it("lists a field's values in order, with counts, the filter's say and a search", () => {
        const model = modelOf({ filters: { grade: { exclude: ["B", null] } } });
        expect(model.get("field-values-by", { field: "grade" })).toEqual([
            { value: "A", count: 4, included: true },
            { value: "B", count: 4, included: false },
            { value: "C", count: 1, included: true },
            { value: "null", count: 1, included: true },
            { value: null, count: 2, included: false },
        ]);
        expect(
            model
                .get("field-values-by", { field: "fruit", search: "P" })
                .map((v) => v.value),
        ).toEqual(["apple", "pear", "plum"]);
        expect(
            model
                .get("field-values-by", { field: "fruit", search: "ea" })
                .map((v) => v.value),
        ).toEqual(["pear"]);
    });

    it("lists the fields, the hidden ones left out", () => {
        const model = modelOf(
            {
                rows: ["fruit"],
                cols: ["season"],
                filters: { orchard: { include: ["North"] } },
            },
            {
                fields: [
                    { name: "pickers", hidden: true },
                    { name: "crates", areas: ["values"] },
                    {
                        name: "size",
                        derive: (record) =>
                            (record as { crates: number }).crates > 9
                                ? "big"
                                : "small",
                    },
                ],
            },
        );
        expect(
            model
                .get("fields")
                .map((f) => [f.name, f.place, f.areas, f.derived, f.filtered]),
        ).toEqual([
            ["crates", "unused", ["values"], false, false],
            ["size", "unused", ["rows", "cols", "values"], true, false],
            ["orchard", "unused", ["rows", "cols", "values"], false, true],
            ["fruit", "rows", ["rows", "cols", "values"], false, false],
            ["season", "cols", ["rows", "cols", "values"], false, false],
            ["grade", "unused", ["rows", "cols", "values"], false, false],
        ]);
    });

    it("answers the questions", () => {
        const model = modelOf({
            rows: ["orchard", "fruit"],
            collapsed: { rows: [["North"]] },
            filters: {
                fruit: { include: ["pear"] },
                grade: { exclude: ["C"] },
            },
        });
        expect(
            model.is("group-collapsed", { axis: "rows", key: ["North"] }),
        ).toBe(true);
        expect(
            model.is("group-collapsed", { axis: "rows", key: ["South"] }),
        ).toBe(false);
        expect(
            model.is("value-filtered", { field: "fruit", value: "apple" }),
        ).toBe(true);
        expect(
            model.is("value-filtered", { field: "fruit", value: "pear" }),
        ).toBe(false);
        expect(model.is("value-filtered", { field: "grade", value: "C" })).toBe(
            true,
        );
        expect(
            model.is("value-filtered", { field: "season", value: 2024 }),
        ).toBe(false);
        expect(model.is("field-filtered", { field: "grade" })).toBe(true);
        expect(model.is("field-filtered", { field: "season" })).toBe(false);
    });

    it("lists the aggregators and the commands with their schemas", () => {
        const model = modelOf();
        expect(model.get("aggregators")[0]).toEqual({
            id: "count",
            inputs: 0,
            kind: "count",
        });
        const commands = model.get("commands");
        expect(commands.map((c) => c.name)).toContain("field.move");
        for (const command of commands) {
            expect(command.description.length).toBeGreaterThan(10);
            expect(command.payloadSchema).toBeTypeOf("object");
            expect(command.resultSchema).toBeTypeOf("object");
        }
    });

    it("gives the computed table as JSON", () => {
        const model = modelOf({
            rows: ["orchard"],
            cols: ["season"],
            values: sumCrates,
        });
        const table = model.get("table");
        expect(table.values).toEqual([
            { id: "s", aggregator: "sum", fields: ["crates"], kind: "number" },
        ]);
        expect(
            table.cells.map((row) => row.map((cell) => cell?.value)),
        ).toEqual([
            [16, 26, 42],
            [27, 31, 58],
            [43, 57, 100],
        ]);
        expect(JSON.parse(JSON.stringify(table))).toEqual(table);
    });

    it("gives the cell a row line and a column line show, the same object while it is the same", () => {
        const model = modelOf({
            rows: ["orchard", "fruit"],
            cols: ["season"],
            values: sumCrates,
            totals: { subtotals: false },
        });
        const rows = model.get("visible-rows");
        const north = rows.findIndex((line) => line.path === "/0");
        const apple = rows.findIndex((line) => line.path === "/0/0");
        // a compact group without subtotals shows no cells
        expect(model.get("cell-value-by", { row: north, col: 0 })).toBe(null);
        const cell = model.get("cell-value-by", { row: apple, col: 0 });
        expect(cell).toEqual({ value: 10, kind: "number", count: 1 });
        expect(cell).toBe(
            model.get("cell-by", {
                rowKey: ["North", "apple"],
                colKey: [2024],
                valueId: "s",
            }),
        );
        // a collapse aggregates nothing again: the cell is the same object
        model.run("group.toggle", { axis: "rows", key: ["South"] });
        expect(model.get("cell-value-by", { row: apple, col: 0 })).toBe(cell);
        expect(model.get("cell-value-by", { row: 99, col: 0 })).toBe(null);
    });

    it("lists each area's items, the same array while they are the same", () => {
        const model = modelOf({
            rows: ["orchard"],
            cols: ["season"],
            values: [...sumCrates, { id: "n", aggregator: "count" }],
        });
        expect(model.get("area-items-by", { area: "rows" })).toEqual([
            "orchard",
        ]);
        expect(model.get("area-items-by", { area: "values" })).toEqual([
            "s",
            "n",
        ]);
        const unused = model.get("area-items-by", { area: "unused" });
        expect(unused).toEqual(["fruit", "crates", "pickers", "grade"]);
        model.run("group.toggle", { axis: "rows", key: ["North"] });
        expect(model.get("area-items-by", { area: "unused" })).toBe(unused);
        model.run("field.move", {
            field: "fruit",
            to: { area: "cols", index: 0 },
        });
        expect(model.get("area-items-by", { area: "unused" })).toEqual([
            "crates",
            "pickers",
            "grade",
        ]);
        expect(model.get("area-items-by", { area: "cols" })).toEqual([
            "fruit",
            "season",
        ]);
    });
});

describe("a field named as a member of Object.prototype", () => {
    const records = [
        { driver: "A", constructor: "Ferrari", toString: "x", points: 25 },
        { driver: "B", constructor: "McLaren", toString: "y", points: 18 },
    ];
    const model = () =>
        createPivotTableModel(
            {
                version: 1,
                rows: ["constructor"],
                values: [{ id: "p", aggregator: "sum", fields: ["points"] }],
            },
            { records },
        );

    it("has no filter until one is set", () => {
        const m = model();
        for (const field of ["constructor", "toString"]) {
            expect(m.get("fields").find((f) => f.name === field)).toMatchObject(
                { filtered: false },
            );
            expect(m.is("field-filtered", { field })).toBe(false);
            expect(m.get("field-attributes-by", { field })).not.toHaveProperty(
                "data-filtered",
            );
        }
        expect(
            m.is("value-filtered", { field: "constructor", value: "Ferrari" }),
        ).toBe(false);
        expect(
            m
                .get("field-values-by", { field: "constructor" })
                .map((each) => [each.value, each.included]),
        ).toEqual([
            ["Ferrari", true],
            ["McLaren", true],
        ]);
    });

    it("takes every filter command, and writes the document back", () => {
        const m = model();
        expect(m.run("filter.clear", { field: "constructor" })).toMatchObject({
            value: { fields: [] },
        });
        m.run("filter.toggle-value", {
            field: "constructor",
            value: "Ferrari",
        });
        expect(m.get("pivot-table-json").filters).toEqual({
            constructor: { exclude: ["Ferrari"] },
        });
        expect(
            m.is("value-filtered", { field: "constructor", value: "Ferrari" }),
        ).toBe(true);
        expect(m.is("field-filtered", { field: "constructor" })).toBe(true);
        expect(m.get("visible-rows").map((row) => row.key)).toContainEqual([
            "McLaren",
        ]);
        m.run("filter.only", { field: "toString", value: "x" });
        m.run("filter.set", { field: "constructor", exclude: [] });
        expect(m.get("pivot-table-json").filters).toEqual({
            toString: { include: ["x"] },
        });
        expect(m.run("filter.clear", { field: "toString" })).toMatchObject({
            value: { fields: ["toString"] },
        });
        expect(m.get("pivot-table-json").filters).toEqual({});
    });
});

describe('is("group-collapsed")', () => {
    it("keeps keys of different types apart", () => {
        const m = createPivotTableModel(
            { version: 1, rows: ["a", "b"] },
            {
                records: [
                    { a: 1, b: "x" },
                    { a: "1", b: "x" },
                    { a: null, b: "x" },
                    { a: "null", b: "x" },
                ],
            },
        );
        const collapsed = (key: Scalar) =>
            m.is("group-collapsed", { axis: "rows", key: [key] });
        m.run("group.set-collapsed", {
            axis: "rows",
            key: [1],
            collapsed: true,
        });
        m.run("group.set-collapsed", {
            axis: "rows",
            key: [null],
            collapsed: true,
        });
        expect([1, "1", null, "null"].map(collapsed)).toEqual([
            true,
            false,
            true,
            false,
        ]);
        m.run("group.toggle", { axis: "rows", key: [1] });
        m.run("group.toggle", { axis: "rows", key: ["null"] });
        expect([1, "1", null, "null"].map(collapsed)).toEqual([
            false,
            false,
            true,
            true,
        ]);
    });
});
