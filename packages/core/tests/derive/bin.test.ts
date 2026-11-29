// `/derive` `bin` (D11): bins of a fixed width, as a derived field of the model.
import { describe, expect, it } from "vitest";
import { bin } from "../../src/derive/index";
import { modelOf } from "../fixture";

describe("bin", () => {
    const byTen = bin("x", 10);

    it("gives each number its bin's lower bound", () => {
        expect([0, 9, 10, 19.5, 20, 105].map((x) => byTen({ x }))).toEqual([
            0, 0, 10, 10, 20, 100,
        ]);
    });

    it("puts a negative number in the bin below it, and -0 in bin 0", () => {
        expect([-0, -1, -10, -10.5, -25].map((x) => byTen({ x }))).toEqual([
            0, -10, -10, -20, -30,
        ]);
        expect(Object.is(byTen({ x: -0 }), 0)).toBe(true);
    });

    it("keeps a value on a bin's edge in that bin with a fractional width", () => {
        const byTenth = bin("x", 0.1);
        expect(byTenth({ x: 0.3 })).toBeCloseTo(0.3);
        expect(byTenth({ x: 0.29 })).toBeCloseTo(0.2);
    });

    it("reads a numeric string and puts anything else in the missing bucket", () => {
        expect(byTen({ x: " 42 " })).toBe(40);
        expect(
            [undefined, null, "", "n/a", Number.NaN, Infinity, true].map((x) =>
                byTen({ x }),
            ),
        ).toEqual([null, null, null, null, null, null, null]);
        expect(byTen({})).toBeNull();
    });

    it("refuses a width that is zero, negative or not finite", () => {
        for (const width of [0, -5, Number.NaN, Infinity]) {
            expect(() => bin("x", width)).toThrow(RangeError);
        }
    });

    it("groups a model's rows as a derived field", () => {
        const model = modelOf(
            {
                rows: ["crateBin"],
                values: [{ id: "n", aggregator: "count", fields: [] }],
            },
            { fields: [{ name: "crateBin", derive: bin("crates", 5) }] },
        );
        expect(
            model
                .get("visible-rows")
                .filter((line) => line.kind === "leaf")
                .map((line) => line.key),
        ).toEqual([[0], [5], [10], [20]]);
    });
});
