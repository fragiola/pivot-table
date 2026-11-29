// `/aggregators/stats` (D5): the statistics, over small data of their own.
import { describe, expect, it } from "vitest";
import {
    median,
    quantile,
    statsAggregators,
    stdev,
    variance,
} from "../../../src/aggregators/stats/index";
import { createPivotTableModel, type Scalar } from "../../../src/index";

function totalOf(
    values: Scalar[],
    aggregator: string,
    options?: Record<string, number | boolean>,
) {
    const model = createPivotTableModel(
        {
            version: 1,
            values: [
                {
                    id: "v",
                    aggregator,
                    fields: ["x"],
                    ...(options && { options }),
                },
            ],
        },
        { records: values.map((x) => ({ x })), aggregators: statsAggregators },
    );
    return model.get("cell-by", { rowKey: [], colKey: [], valueId: "v" })
        ?.value;
}

describe("the stats aggregators", () => {
    it("are four, all numbers over one field", () => {
        expect(statsAggregators).toEqual([median, quantile, variance, stdev]);
        for (const each of statsAggregators) {
            expect([each.inputs, each.kind]).toEqual([1, "number"]);
        }
    });

    it("takes the median of an odd and of an even count", () => {
        expect(totalOf([5, 1, 3], "median")).toBe(3);
        expect(totalOf([8, 1, 4, 2], "median")).toBe(3);
        expect(totalOf(["a", null], "median")).toBe(null);
    });

    it("interpolates a quantile between the closest ranks", () => {
        const values = [10, 20, 30, 40, 50];
        expect(totalOf(values, "quantile", { q: 0.9 })).toBe(46);
        expect(totalOf(values, "quantile", { q: 0 })).toBe(10);
        expect(totalOf(values, "quantile", { q: 1 })).toBe(50);
        expect(totalOf(values, "quantile")).toBe(30);
    });

    it("computes a sample variance by default, a population's on request", () => {
        const values = [2, 4, 4, 4, 5, 5, 7, 9];
        expect(totalOf(values, "variance", { population: true })).toBe(4);
        expect(totalOf(values, "stdev", { population: true })).toBe(2);
        expect(totalOf(values, "variance")).toBeCloseTo(32 / 7);
        expect(totalOf([3], "variance")).toBe(null);
        expect(totalOf([3], "variance", { population: true })).toBe(0);
    });

    it("skips what is not a number, NaN included", () => {
        expect(totalOf([1, "x", Number.NaN, 3, null], "median")).toBe(2);
    });
});
