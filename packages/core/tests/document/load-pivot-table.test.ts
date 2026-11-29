import { describe, expect, it } from "vitest";
import {
    builtInAggregators,
    createPivotTableModel,
    PivotTableValidationError,
    validatePivotTable,
} from "../../src/index";
import { HARVEST, modelOf } from "../fixture";

describe("the document (D1)", () => {
    it("fills every default", () => {
        expect(modelOf().get("pivot-table-json")).toEqual({
            version: 1,
            rows: [],
            cols: [],
            values: [],
            valuesAxis: "cols",
            filters: {},
            order: {
                rows: { by: "key", direction: "asc" },
                cols: { by: "key", direction: "asc" },
            },
            collapsed: { rows: [], cols: [] },
            totals: { rows: true, cols: true, subtotals: true },
            rowLayout: "compact",
        });
    });

    it("generates the ids a document leaves out, skipping the ones it has", () => {
        const model = modelOf({
            values: [
                { aggregator: "count" },
                { id: "v1", aggregator: "sum", fields: ["crates"] },
            ],
        });
        expect(model.get("pivot-table-json").values.map((v) => v.id)).toEqual([
            "v2",
            "v1",
        ]);
    });

    it("takes the app's createId", () => {
        let n = 0;
        const model = modelOf(
            { values: [{ aggregator: "count" }] },
            { createId: () => `id-${++n}` },
        );
        expect(model.get("pivot-table-json").values[0]?.id).toBe("id-1");
    });

    it("writes back a document that loads to the same one (a stable round trip)", () => {
        const json = {
            rows: ["orchard", "fruit"],
            cols: ["season"],
            values: [
                { aggregator: "sum", fields: ["crates"] },
                { aggregator: "count" },
            ],
            valuesAxis: "rows" as const,
            filters: { grade: { exclude: [null, "C"] } },
            order: {
                rows: {
                    by: "value" as const,
                    valueId: "v1",
                    direction: "desc" as const,
                },
            },
            collapsed: { rows: [["North"]] },
            totals: { cols: false },
            rowLayout: "tabular" as const,
        };
        const once = modelOf(json).get("pivot-table-json");
        const twice = modelOf(structuredClone(once) as never).get(
            "pivot-table-json",
        );
        expect(twice).toEqual(once);
        expect(JSON.parse(JSON.stringify(once))).toEqual(once);
    });

    it("is frozen, through and through", () => {
        const document = modelOf({ values: [{ aggregator: "count" }] }).get(
            "pivot-table-json",
        );
        expect(Object.isFrozen(document)).toBe(true);
        expect(Object.isFrozen(document.values[0])).toBe(true);
        expect(Object.isFrozen(document.order.rows)).toBe(true);
    });

    it("throws a PivotTableValidationError with every issue at its JSON path", () => {
        const load = () =>
            createPivotTableModel(
                {
                    version: 1,
                    rows: ["fruit", "fruit"],
                    cols: ["fruit"],
                    values: [
                        { id: "a", aggregator: "nope" },
                        { id: "a", aggregator: "sum", fields: [] },
                    ],
                    order: {
                        cols: { by: "value", valueId: "zz", direction: "asc" },
                    },
                    collapsed: { rows: [[], ["apple", "x"]] },
                },
                { records: HARVEST },
            );
        expect(load).toThrow(PivotTableValidationError);
        try {
            load();
        } catch (error) {
            expect((error as PivotTableValidationError).issues).toEqual([
                { path: "/values/1/id", message: 'duplicates the id "a"' },
                { path: "/values/0", message: 'unknown aggregator "nope"' },
                {
                    path: "/values/1",
                    message: 'aggregator "sum" reads 1 field, not 0',
                },
                {
                    path: "/rows/1",
                    message: 'field "fruit" is already on the rows',
                },
                {
                    path: "/cols/0",
                    message: 'field "fruit" is already on the rows',
                },
                {
                    path: "/collapsed/rows/0",
                    message: "the total cannot be collapsed",
                },
                {
                    path: "/collapsed/rows/1",
                    message: "a leaf group cannot be collapsed",
                },
                { path: "/order/cols/valueId", message: 'no value "zz"' },
            ]);
        }
    });

    it("reports the shape first, against the JSON Schema", () => {
        expect(
            validatePivotTable({
                version: 2,
                rows: "fruit",
                extra: 1,
                totals: { rows: "yes" },
            }),
        ).toEqual([
            { path: "/version", message: "must be one of [1]" },
            { path: "/rows", message: "must be an array" },
            { path: "/extra", message: "is not allowed" },
            { path: "/totals/rows", message: "must be a boolean" },
        ]);
        expect(validatePivotTable(null)).toEqual([
            { path: "", message: "must be an object" },
        ]);
    });

    it("checks the fields' areas and hidden flags, given the fields", () => {
        expect(
            validatePivotTable(
                {
                    version: 1,
                    rows: ["secret"],
                    cols: ["crates"],
                    values: [{ aggregator: "sum", fields: ["fruit"] }],
                },
                {
                    fields: [
                        { name: "secret", hidden: true },
                        { name: "crates", areas: ["values"] },
                        { name: "fruit", areas: ["rows", "cols"] },
                    ],
                },
            ),
        ).toEqual([
            {
                path: "/values/0",
                message: 'field "fruit" is not allowed in values',
            },
            { path: "/rows/0", message: 'field "secret" is hidden' },
            {
                path: "/cols/0",
                message: 'field "crates" is not allowed in cols',
            },
        ]);
    });

    it("knows only the aggregators given to it", () => {
        const json = {
            version: 1,
            values: [{ aggregator: "median", fields: ["crates"] }],
        };
        expect(validatePivotTable(json)).toHaveLength(1);
        expect(
            validatePivotTable(json, {
                aggregators: [
                    ...builtInAggregators,
                    {
                        ...builtInAggregators[0],
                        id: "median",
                        inputs: 1,
                    } as never,
                ],
            }),
        ).toEqual([]);
    });
});
