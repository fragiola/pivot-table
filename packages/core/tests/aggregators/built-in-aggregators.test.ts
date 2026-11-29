// The root's aggregators (D5), each over its own small data, through a model: a cell is fed its
// records, a subtotal or a total is fed every record under it.
import { describe, expect, it } from "vitest";
import {
    builtInAggregators,
    createPivotTableModel,
    defineAggregator,
    type Scalar,
} from "../../src/index";

type Row = Record<string, Scalar>;

/** The grand total of one value over records. */
function totalOf(
    records: Row[],
    aggregator: string,
    fields: string[] = [],
    options?: Record<string, string>,
) {
    const model = createPivotTableModel(
        {
            version: 1,
            values: [
                { id: "v", aggregator, fields, ...(options && { options }) },
            ],
        },
        { records },
    );
    return model.get("cell-by", { rowKey: [], colKey: [], valueId: "v" });
}

const nums = (...values: Scalar[]) => values.map((x) => ({ x }));

describe("the built-in aggregators", () => {
    it("lists thirteen, in the root's order", () => {
        expect(builtInAggregators.map((a) => [a.id, a.inputs, a.kind])).toEqual(
            [
                ["count", 0, "count"],
                ["countUnique", 1, "count"],
                ["listUnique", 1, "text"],
                ["sum", 1, "number"],
                ["average", 1, "number"],
                ["min", 1, "number"],
                ["max", 1, "number"],
                ["first", 1, "scalar"],
                ["last", 1, "scalar"],
                ["sumOverSum", 2, "ratio"],
                ["fractionOfTotal", 1, "ratio"],
                ["fractionOfRow", 1, "ratio"],
                ["fractionOfColumn", 1, "ratio"],
            ],
        );
    });

    it("counts records (0 inputs)", () => {
        expect(totalOf(nums(1, null, "a"), "count")).toEqual({
            value: 3,
            kind: "count",
            count: 3,
        });
    });

    it("counts and lists distinct values, the missing one left out", () => {
        const records = nums("b", "a", "b", null, 10, 9, "null");
        expect(totalOf(records, "countUnique", ["x"])?.value).toBe(5);
        expect(totalOf(records, "listUnique", ["x"])?.value).toEqual([
            9,
            10,
            "a",
            "b",
            "null",
        ]);
    });

    it("sums, averages and takes extremes of numbers, skipping the rest and NaN", () => {
        const records = nums(4, "7", null, Number.NaN, 2, true, -3);
        expect(totalOf(records, "sum", ["x"])?.value).toBe(3);
        expect(totalOf(records, "average", ["x"])?.value).toBe(1);
        expect(totalOf(records, "min", ["x"])?.value).toBe(-3);
        expect(totalOf(records, "max", ["x"])?.value).toBe(4);
    });

    it("gives null, never NaN, where there is no number", () => {
        const records = nums("a", null);
        for (const id of ["sum", "average", "min", "max"]) {
            expect(totalOf(records, id, ["x"])?.value).toBe(null);
        }
    });

    it("takes the first and last values in record order, skipping missing ones", () => {
        const records = nums(null, "c", "a", null, "b", null);
        expect(totalOf(records, "first", ["x"])?.value).toBe("c");
        expect(totalOf(records, "last", ["x"])?.value).toBe("b");
    });

    it("divides two sums (2 inputs), null on a division by zero", () => {
        const records = [
            { a: 6, b: 1 },
            { a: 4, b: 3 },
            { a: null, b: 1 },
        ];
        expect(totalOf(records, "sumOverSum", ["a", "b"])?.value).toBe(2);
        expect(totalOf([{ a: 5, b: 0 }], "sumOverSum", ["a", "b"])?.value).toBe(
            null,
        );
        expect(
            totalOf([{ a: 5, b: "x" }], "sumOverSum", ["a", "b"])?.value,
        ).toBe(null);
    });

    it("reads fractions over the grand total, the row and the column", () => {
        const records = [
            { r: "a", c: "x", n: 1 },
            { r: "a", c: "y", n: 3 },
            { r: "b", c: "x", n: 4 },
            { r: "b", c: "y", n: 2 },
        ];
        const model = createPivotTableModel(
            {
                version: 1,
                rows: ["r"],
                cols: ["c"],
                values: [
                    { id: "t", aggregator: "fractionOfTotal", fields: ["n"] },
                    { id: "r", aggregator: "fractionOfRow", fields: ["n"] },
                    { id: "c", aggregator: "fractionOfColumn", fields: ["n"] },
                    {
                        id: "k",
                        aggregator: "fractionOfTotal",
                        fields: ["n"],
                        options: { over: "count" },
                    },
                ],
            },
            { records },
        );
        const at = (valueId: string, rowKey: Scalar[], colKey: Scalar[]) =>
            model.get("cell-by", { rowKey, colKey, valueId })?.value;
        expect(at("t", ["a"], ["y"])).toBe(0.3);
        expect(at("r", ["a"], ["y"])).toBe(0.75);
        expect(at("c", ["a"], ["y"])).toBe(0.6);
        expect(at("k", ["a"], ["y"])).toBe(0.25);
        expect(at("t", [], [])).toBe(1);
        expect(at("r", ["b"], [])).toBe(1);
        expect(at("c", [], ["x"])).toBe(1);
    });

    it("gives null for a fraction of a zero total", () => {
        expect(totalOf(nums(0, 0), "fractionOfTotal", ["x"])?.value).toBe(null);
    });

    it("takes an app's own aggregator", () => {
        const span = defineAggregator<{ lo: number; hi: number } | null>({
            id: "span",
            inputs: 1,
            kind: "number",
            init: () => null,
            push(acc, value) {
                if (typeof value !== "number") return acc;
                return acc
                    ? {
                          lo: Math.min(acc.lo, value),
                          hi: Math.max(acc.hi, value),
                      }
                    : { lo: value, hi: value };
            },
            value: (acc) => (acc ? acc.hi - acc.lo : null),
        });
        const model = createPivotTableModel(
            {
                version: 1,
                values: [{ id: "v", aggregator: "span", fields: ["x"] }],
            },
            {
                records: nums(3, 9, 4),
                aggregators: [...builtInAggregators, span],
            },
        );
        expect(
            model.get("cell-by", { rowKey: [], colKey: [], valueId: "v" })
                ?.value,
        ).toBe(6);
        expect(Object.isFrozen(span)).toBe(true);
    });

    it("turns an app aggregator's NaN or Infinity into null", () => {
        const bad = defineAggregator({
            id: "bad",
            inputs: 0,
            kind: "number",
            init: () => 0,
            push: (n) => n + 1,
            value: (n) => n / 0,
        });
        const model = createPivotTableModel(
            { version: 1, values: [{ id: "v", aggregator: "bad" }] },
            { records: nums(1), aggregators: [bad] },
        );
        expect(
            model.get("cell-by", { rowKey: [], colKey: [], valueId: "v" })
                ?.value,
        ).toBe(null);
    });
});
