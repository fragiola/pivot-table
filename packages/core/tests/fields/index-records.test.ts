import { describe, expect, it } from "vitest";
import {
    fieldColumn,
    indexRecords,
    rankOf,
    scalarOf,
} from "../../src/fields/index-records";

describe("indexRecords (D4, stage 1)", () => {
    it("codes each field's distinct values and counts them", () => {
        const index = indexRecords([{ k: "x" }, { k: "y" }, { k: "x" }], []);
        const column = index.fields.get("k");
        expect(column?.values).toEqual(["x", "y"]);
        expect([...(column?.codes ?? [])]).toEqual([0, 1, 0]);
        expect(column?.counts).toEqual([2, 1]);
    });

    it('keeps the missing bucket apart from the string "null"', () => {
        const index = indexRecords(
            [{ k: null }, { k: "null" }, {}, { k: undefined }],
            [],
        );
        const column = index.fields.get("k");
        expect(column?.values).toEqual([null, "null"]);
        expect(column?.counts).toEqual([3, 1]);
    });

    it("finds every key of every record, the configured fields first", () => {
        const index = indexRecords([{ a: 1 }, { b: 2 }], [{ name: "z" }]);
        expect([...index.fields.keys()]).toEqual(["z", "a", "b"]);
    });

    it("computes a derived field once per record", () => {
        let calls = 0;
        const index = indexRecords(
            [{ n: 1 }, { n: 12 }, { n: 15 }],
            [
                {
                    name: "tens",
                    derive: (record) => {
                        calls++;
                        return (
                            Math.floor((record as { n: number }).n / 10) * 10
                        );
                    },
                },
            ],
        );
        expect(calls).toBe(3);
        expect(index.fields.get("tens")?.values).toEqual([0, 10]);
        expect(index.fields.get("tens")?.derived).toBe(true);
    });

    it("infers the datatype from the first values", () => {
        const index = indexRecords(
            [
                { n: 1, s: "a", b: true, d: new Date(0), m: 1 },
                { n: null, s: "b", b: false, d: new Date(1000), m: "x" },
            ],
            [],
        );
        const types = Object.fromEntries(
            [...index.fields.values()].map((c) => [c.name, c.datatype]),
        );
        expect(types).toEqual({
            n: "number",
            s: "string",
            b: "boolean",
            d: "date",
            m: "string",
        });
        expect(index.fields.get("d")?.values).toEqual([0, 1000]);
    });

    it("reads values with a given datatype", () => {
        expect(scalarOf(" 12.5 ", "number")).toBe(12.5);
        expect(scalarOf("twelve", "number")).toBe("twelve");
        expect(scalarOf("", "number")).toBe("");
        expect(scalarOf(7, "string")).toBe("7");
        expect(scalarOf(true, "string")).toBe("true");
        expect(scalarOf("true", "boolean")).toBe(true);
        expect(scalarOf("2025-01-01T00:00:00Z", "date")).toBe(
            Date.UTC(2025, 0, 1),
        );
        expect(scalarOf(new Date(Number.NaN), "date")).toBe(null);
        expect(scalarOf(Number.NaN, "number")).toBe(null);
        expect(scalarOf(undefined, "string")).toBe(null);
        expect(scalarOf({ toString: () => "obj" }, "string")).toBe("obj");
    });

    it("gives an all-missing column for a field no record holds", () => {
        const index = indexRecords([{ a: 1 }, { a: 2 }], []);
        const column = fieldColumn(index, "ghost");
        expect(column.values).toEqual([null]);
        expect(column.counts).toEqual([2]);
        expect(fieldColumn(index, "ghost")).toBe(column);
    });

    it("ranks codes by an explicit order, unknown values after it in natural order", () => {
        const index = indexRecords(
            ["high", "zeta", "low", "alpha", "mid"].map((level) => ({ level })),
            [],
        );
        const column = index.fields.get("level");
        if (!column) throw new Error("no column");
        const rank = rankOf(column, {
            name: "level",
            order: ["low", "mid", "high"],
        });
        const ordered = column.values
            .map((value, code) => ({ value, rank: rank[code] as number }))
            .sort((a, b) => a.rank - b.rank)
            .map(({ value }) => value);
        expect(ordered).toEqual(["low", "mid", "high", "alpha", "zeta"]);
    });
});
