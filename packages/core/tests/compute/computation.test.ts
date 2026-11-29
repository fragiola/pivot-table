// The staged computation through the model's reads (D4, D8), and the edge cases of Epic #5, each
// with its own test and its own data.
import { describe, expect, it } from "vitest";
import { statsAggregators } from "../../src/aggregators/stats/index";
import {
    builtInAggregators,
    createPivotTableModel,
    type Scalar,
} from "../../src/index";
import { cellOf, modelOf } from "../fixture";

const keys = (lines: readonly { key: readonly Scalar[] }[]) =>
    lines.map((line) => line.key);

const sumCrates = [{ id: "s", aggregator: "sum", fields: ["crates"] }];

describe("grouping and totals", () => {
    it("crosses rows and columns, with subtotals and grand totals", () => {
        const model = modelOf({
            rows: ["orchard", "fruit"],
            cols: ["season"],
            values: sumCrates,
        });
        expect(cellOf(model, ["North", "apple"], [2024])).toBe(10);
        expect(cellOf(model, ["North"], [2025])).toBe(26);
        expect(cellOf(model, ["South"], [])).toBe(58);
        expect(cellOf(model, [], [2024])).toBe(43);
        expect(cellOf(model, [], [])).toBe(100);
        expect(
            model.get("cell-by", {
                rowKey: ["North", "plum"],
                colKey: [2024],
                valueId: "s",
            }),
        ).toEqual({
            value: null,
            kind: "number",
            count: 0,
        });
        expect(
            model.get("cell-by", { rowKey: [], colKey: [], valueId: "nope" }),
        ).toBe(undefined);
    });

    it("counts each cell's records", () => {
        const model = modelOf({
            rows: ["orchard"],
            values: [{ id: "c", aggregator: "count" }],
        });
        expect(
            model.get("cell-by", {
                rowKey: ["South"],
                colKey: [],
                valueId: "c",
            })?.count,
        ).toBe(7);
    });

    it("shows only the grand total over empty data", () => {
        const model = modelOf(
            {
                rows: ["orchard"],
                cols: ["season"],
                values: [{ id: "c", aggregator: "count" }],
            },
            { records: [] },
        );
        expect(model.get("visible-rows").map((line) => line.kind)).toEqual([
            "total",
        ]);
        expect(model.get("visible-cols").map((line) => line.kind)).toEqual([
            "total",
        ]);
        expect(
            model.get("cell-by", { rowKey: [], colKey: [], valueId: "c" }),
        ).toEqual({
            value: null,
            kind: "count",
            count: 0,
        });
    });

    it("works with rows only", () => {
        const model = modelOf({ rows: ["fruit"], values: sumCrates });
        expect(keys(model.get("visible-rows"))).toEqual([
            ["apple"],
            ["pear"],
            ["plum"],
            [],
        ]);
        expect(keys(model.get("visible-cols"))).toEqual([[]]);
        expect(cellOf(model, ["pear"], [])).toBe(22);
    });

    it("works with columns only", () => {
        const model = modelOf({
            cols: ["fruit"],
            values: sumCrates,
            totals: { rows: false },
        });
        expect(keys(model.get("visible-rows"))).toEqual([[]]);
        expect(keys(model.get("visible-cols"))).toEqual([
            ["apple"],
            ["pear"],
            ["plum"],
            [],
        ]);
        expect(cellOf(model, [], ["plum"])).toBe(20);
    });

    it("works with neither: one cell, the grand total", () => {
        const model = modelOf({
            values: sumCrates,
            totals: { rows: false, cols: false },
        });
        expect(model.get("table").cells).toEqual([
            [{ value: 100, kind: "number", count: 12 }],
        ]);
    });

    it("leaves only the grand total when a filter excludes every value", () => {
        const model = modelOf({
            rows: ["fruit"],
            values: sumCrates,
            filters: { fruit: { include: [] } },
        });
        expect(keys(model.get("visible-rows"))).toEqual([[]]);
        expect(cellOf(model, [], [])).toBe(null);
    });

    it('keeps the missing bucket apart from the string "null"', () => {
        const model = modelOf({
            rows: ["grade"],
            values: [{ id: "c", aggregator: "count" }],
        });
        expect(keys(model.get("visible-rows"))).toEqual([
            ["A"],
            ["B"],
            ["C"],
            ["null"],
            [null],
            [],
        ]);
        expect(cellOf(model, [null], [])).toBe(2);
        expect(cellOf(model, ["null"], [])).toBe(1);
    });

    it("groups unicode field names and values", () => {
        const model = createPivotTableModel(
            {
                version: 1,
                rows: ["país"],
                cols: ["年"],
                values: [{ id: "n", aggregator: "sum", fields: ["数量 📦"] }],
            },
            {
                records: [
                    { país: "Ísland", 年: "二〇二五", "数量 📦": 2 },
                    { país: "Ísland", 年: "二〇二五", "数量 📦": 5 },
                    { país: "Émirats", 年: "二〇二四", "数量 📦": 1 },
                ],
            },
        );
        expect(
            model.get("cell-by", {
                rowKey: ["Ísland"],
                colKey: ["二〇二五"],
                valueId: "n",
            })?.value,
        ).toBe(7);
        expect(model.get("fields").map((field) => field.name)).toEqual([
            "país",
            "年",
            "数量 📦",
        ]);
    });

    it("groups ragged rows with a header, short rows in the missing bucket", () => {
        const model = createPivotTableModel(
            {
                version: 1,
                rows: ["kind"],
                values: [{ id: "c", aggregator: "count" }],
            },
            {
                records: [
                    ["kind", "n"],
                    ["a", 1],
                    ["b"],
                    [],
                    ["a", 2, "extra"],
                ],
            },
        );
        expect(keys(model.get("visible-rows"))).toEqual([
            ["a"],
            ["b"],
            [null],
            [],
        ]);
        expect(model.get("records")).toEqual([
            { kind: "a", n: 1 },
            { kind: "b", n: null },
            { kind: null, n: null },
            { kind: "a", n: 2 },
        ]);
    });
});

describe("subtotals are aggregations of their records", () => {
    const records = [
        { g: "x", h: "p", n: 1, t: "a" },
        { g: "x", h: "p", n: 2, t: "b" },
        { g: "x", h: "q", n: 10, t: "a" },
        { g: "x", h: "q", n: 20, t: "a" },
        { g: "x", h: "q", n: 30, t: "c" },
        { g: "y", h: "p", n: 7, t: "b" },
    ];
    const model = createPivotTableModel(
        {
            version: 1,
            rows: ["g", "h"],
            values: [
                { id: "median", aggregator: "median", fields: ["n"] },
                { id: "unique", aggregator: "countUnique", fields: ["t"] },
                { id: "first", aggregator: "first", fields: ["t"] },
                { id: "last", aggregator: "last", fields: ["n"] },
                { id: "average", aggregator: "average", fields: ["n"] },
            ],
        },
        { records, aggregators: [...builtInAggregators, ...statsAggregators] },
    );
    const at = (valueId: string, rowKey: Scalar[]) =>
        model.get("cell-by", { rowKey, colKey: [], valueId })?.value;

    it("a median of a group is its records' median, not the median of its children's", () => {
        // its children's medians are 1.5 and 20; its records' (1, 2, 10, 20, 30) is 10
        expect(at("median", ["x", "p"])).toBe(1.5);
        expect(at("median", ["x", "q"])).toBe(20);
        expect(at("median", ["x"])).toBe(10);
        expect(at("median", [])).toBe(8.5);
    });

    it("a unique count of a group counts its records' distinct values once", () => {
        expect(at("unique", ["x", "p"])).toBe(2);
        expect(at("unique", ["x", "q"])).toBe(2);
        expect(at("unique", ["x"])).toBe(3);
        expect(at("unique", [])).toBe(3);
    });

    it("first and last of a group are its records' in record order", () => {
        expect(at("first", ["x", "q"])).toBe("a");
        expect(at("first", ["y"])).toBe("b");
        expect(at("last", ["x"])).toBe(30);
        expect(at("last", [])).toBe(7);
    });

    it("an average of a group weighs each record, not each child", () => {
        expect(at("average", ["x"])).toBe(12.6);
    });
});

describe("ordering", () => {
    it("sorts mixed numbers and strings naturally", () => {
        const model = createPivotTableModel(
            { version: 1, rows: ["bin"] },
            {
                records: ["row 10", 3, "row 9", "Row 1", 20, null, "row 2"].map(
                    (bin) => ({ bin }),
                ),
            },
        );
        expect(keys(model.get("visible-rows"))).toEqual([
            [3],
            [20],
            ["Row 1"],
            ["row 2"],
            ["row 9"],
            ["row 10"],
            [null],
            [],
        ]);
    });

    it("follows a field's explicit order, unknown values after it in natural order", () => {
        const model = modelOf(
            { rows: ["fruit"] },
            { fields: [{ name: "fruit", order: ["plum", "kiwi"] }] },
        );
        expect(keys(model.get("visible-rows"))).toEqual([
            ["plum"],
            ["apple"],
            ["pear"],
            [],
        ]);
    });

    it("follows a field's comparator", () => {
        const model = modelOf(
            { rows: ["fruit"] },
            {
                fields: [
                    {
                        name: "fruit",
                        order: (a, b) =>
                            String(b).length - String(a).length ||
                            String(a).localeCompare(String(b)),
                    },
                ],
            },
        );
        expect(keys(model.get("visible-rows"))).toEqual([
            ["apple"],
            ["pear"],
            ["plum"],
            [],
        ]);
    });

    it("reverses the key order, the missing bucket still last", () => {
        const model = modelOf({
            rows: ["grade"],
            order: { rows: { by: "key", direction: "desc" } },
        });
        expect(keys(model.get("visible-rows"))).toEqual([
            ["null"],
            ["C"],
            ["B"],
            ["A"],
            [null],
            [],
        ]);
    });

    it("orders by a value's totals, at every level, ties by key", () => {
        const model = modelOf({
            rows: ["orchard", "fruit"],
            cols: ["season"],
            values: sumCrates,
            order: { rows: { by: "value", valueId: "s", direction: "desc" } },
        });
        // South 58, North 42; South: apple 34, plum 12, pear 12 (tie: by key, pear first)
        expect(keys(model.get("visible-rows"))).toEqual([
            ["South"],
            ["South", "apple"],
            ["South", "pear"],
            ["South", "plum"],
            ["North"],
            ["North", "apple"],
            ["North", "pear"],
            ["North", "plum"],
            [],
        ]);
        model.run("order.set", {
            axis: "cols",
            order: { by: "value", valueId: "s", direction: "asc" },
        });
        expect(keys(model.get("visible-cols"))).toEqual([[2024], [2025], []]);
    });
});

describe("the layout of the lines and headers", () => {
    const json = {
        rows: ["orchard", "fruit"],
        cols: ["season", "grade"],
        values: [
            { id: "s", aggregator: "sum", fields: ["crates"] },
            { id: "c", aggregator: "count" },
        ],
        filters: { grade: { include: ["A", "B"] } },
    };

    it("lists compact rows as a tree: each group before its children, its cells its subtotal", () => {
        const model = modelOf({ ...json, valuesAxis: "cols" });
        expect(
            model
                .get("visible-rows")
                .map((line) => [line.path, line.kind, line.depth, line.cells]),
        ).toEqual([
            ["/0", "group", 1, true],
            ["/0/0", "leaf", 2, true],
            ["/0/1", "leaf", 2, true],
            ["/1", "group", 1, true],
            ["/1/0", "leaf", 2, true],
            ["/1/1", "leaf", 2, true],
            ["/1/2", "leaf", 2, true],
            ["", "total", 0, true],
        ]);
        model.run("totals.set", { subtotals: false });
        expect(model.get("visible-rows")[0]?.cells).toBe(false);
    });

    it("nests the columns: children, then the group's subtotal, one column per value", () => {
        const model = modelOf(json);
        expect(
            model
                .get("visible-cols")
                .map((line) => [line.key, line.kind, line.valueId]),
        ).toEqual([
            [[2024, "A"], "leaf", "s"],
            [[2024, "A"], "leaf", "c"],
            [[2024], "subtotal", "s"],
            [[2024], "subtotal", "c"],
            [[2025, "A"], "leaf", "s"],
            [[2025, "A"], "leaf", "c"],
            [[2025, "B"], "leaf", "s"],
            [[2025, "B"], "leaf", "c"],
            [[2025], "subtotal", "s"],
            [[2025], "subtotal", "c"],
            [[], "total", "s"],
            [[], "total", "c"],
        ]);
    });

    it("spans each column header over its lines and header levels", () => {
        const model = modelOf(json);
        expect(
            model
                .get("col-headers")
                .map((h) => [
                    h.kind,
                    h.key,
                    h.level,
                    h.levels,
                    h.start,
                    h.span,
                ]),
        ).toEqual([
            ["group", [2024], 0, 1, 0, 4],
            ["group", [2025], 0, 1, 4, 6],
            ["total", [], 0, 2, 10, 2],
            ["leaf", [2024, "A"], 1, 1, 0, 2],
            ["subtotal", [2024], 1, 1, 2, 2],
            ["leaf", [2025, "A"], 1, 1, 4, 2],
            ["leaf", [2025, "B"], 1, 1, 6, 2],
            ["subtotal", [2025], 1, 1, 8, 2],
            ...[..."scscscscscsc"].map((_, i) => [
                "value",
                model.get("visible-cols")[i]?.key,
                2,
                1,
                i,
                1,
            ]),
        ]);
        expect(
            model
                .get("col-headers")
                .filter((h) => h.kind === "value")
                .map((h) => h.valueId),
        ).toEqual([..."scscscscscsc"]);
    });

    it("spans adjacent equal prefixes once in the tabular layout", () => {
        const model = modelOf({
            rows: ["orchard", "fruit", "season"],
            values: sumCrates,
            rowLayout: "tabular",
            totals: { subtotals: false },
        });
        const orchards = model.get("row-headers").filter((h) => h.level === 0);
        expect(orchards.map((h) => [h.key, h.start, h.span])).toEqual([
            [["North"], 0, 5],
            [["South"], 5, 5],
            [[], 10, 1],
        ]);
        const fruits = model.get("row-headers").filter((h) => h.level === 1);
        expect(fruits.map((h) => [h.key, h.span])).toEqual([
            [["North", "apple"], 2],
            [["North", "pear"], 2],
            [["North", "plum"], 1],
            [["South", "apple"], 2],
            [["South", "pear"], 1],
            [["South", "plum"], 2],
        ]);
    });

    it("shows a collapsed group as one line holding its subtotal", () => {
        const model = modelOf({
            ...json,
            collapsed: { cols: [[2025]] },
        });
        expect(
            model
                .get("visible-cols")
                .map((line) => [line.key, line.kind, line.collapsed]),
        ).toEqual([
            [[2024, "A"], "leaf", false],
            [[2024, "A"], "leaf", false],
            [[2024], "subtotal", false],
            [[2024], "subtotal", false],
            [[2025], "group", true],
            [[2025], "group", true],
            [[], "total", false],
            [[], "total", false],
        ]);
        const header = model.get("col-headers").find((h) => h.collapsed);
        expect([header?.level, header?.levels, header?.span]).toEqual([
            0, 2, 2,
        ]);
    });

    it("lays several values along the rows on request", () => {
        const model = modelOf({ ...json, valuesAxis: "rows" });
        expect(
            model
                .get("visible-rows")
                .slice(0, 2)
                .map((l) => [l.key, l.valueId]),
        ).toEqual([
            [["North"], "s"],
            [["North"], "c"],
        ]);
        expect(
            model.get("visible-cols").every((line) => line.valueId === null),
        ).toBe(true);
        const table = model.get("table");
        expect(table.cells[0]?.[0]?.value).toBe(16);
        expect(table.cells[1]?.[0]?.value).toBe(2);
        const values = model
            .get("row-headers")
            .filter((h) => h.kind === "value");
        expect(
            values.slice(0, 2).map((h) => [h.level, h.start, h.valueId]),
        ).toEqual([
            [1, 0, "s"],
            [1, 1, "c"],
        ]);
    });

    it("hides the grand totals on request", () => {
        const model = modelOf({
            ...json,
            totals: { rows: false, cols: false },
        });
        expect(
            model.get("visible-rows").some((line) => line.kind === "total"),
        ).toBe(false);
        expect(
            model.get("visible-cols").some((line) => line.kind === "total"),
        ).toBe(false);
    });
});
