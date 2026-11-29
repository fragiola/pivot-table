import { describe, expect, it } from "vitest";
import { modelOf } from "../fixture";

const values = (model: ReturnType<typeof modelOf>) =>
    model.get("pivot-table-json").values;

describe("the value commands", () => {
    it("value.add adds a value and returns its id", () => {
        const model = modelOf({ values: [{ id: "v1", aggregator: "count" }] });
        const result = model.run("value.add", {
            aggregator: "sum",
            fields: ["crates"],
            index: 0,
        });
        expect(result).toEqual({ ok: true, value: { valueId: "v2" } });
        expect(values(model).map((v) => v.id)).toEqual(["v2", "v1"]);
    });

    it("value.add takes an id of the app's, and refuses a taken one", () => {
        const model = modelOf();
        expect(
            model.run("value.add", {
                aggregator: "count",
                fields: [],
                id: "n",
            }),
        ).toEqual({
            ok: true,
            value: { valueId: "n" },
        });
        expect(
            model.run("value.add", {
                aggregator: "count",
                fields: [],
                id: "n",
            }),
        ).toMatchObject({
            ok: false,
            error: { code: "refused", path: "/id" },
        });
    });

    it("value.add refuses an unknown aggregator and a wrong number of fields", () => {
        const model = modelOf();
        expect(
            model.run("value.add", { aggregator: "mode", fields: [] }),
        ).toMatchObject({
            ok: false,
            error: { code: "refused", message: 'unknown aggregator "mode"' },
        });
        expect(
            model.run("value.add", {
                aggregator: "sumOverSum",
                fields: ["crates"],
            }),
        ).toMatchObject({
            ok: false,
            error: {
                code: "refused",
                message: 'aggregator "sumOverSum" reads 2 fields, not 1',
            },
        });
        expect(
            model.run("value.add", { aggregator: "sum", fields: ["ghost"] }),
        ).toMatchObject({
            ok: false,
            error: { code: "not_found", path: "/fields/0" },
        });
    });

    it("value.add refuses a field not allowed in the values", () => {
        const model = modelOf(
            {},
            { fields: [{ name: "fruit", areas: ["rows"] }] },
        );
        expect(
            model.can("value.add", {
                aggregator: "countUnique",
                fields: ["fruit"],
            }),
        ).toBe(false);
    });

    it("never asks the app for an id in a dry run", () => {
        let calls = 0;
        const model = modelOf({}, { createId: () => `id${++calls}` });
        expect(
            model.check("value.add", { aggregator: "count", fields: [] }).ok,
        ).toBe(true);
        expect(calls).toBe(0);
        expect(
            model.run("value.add", { aggregator: "count", fields: [] }),
        ).toEqual({
            ok: true,
            value: { valueId: "id1" },
        });
    });

    it("value.remove removes a value, and an order by it goes back to keys", () => {
        const model = modelOf({
            values: [
                { id: "a", aggregator: "count" },
                { id: "b", aggregator: "count" },
            ],
            order: { rows: { by: "value", valueId: "a", direction: "desc" } },
        });
        model.run("value.remove", { valueId: "a" });
        expect(values(model).map((v) => v.id)).toEqual(["b"]);
        expect(model.get("pivot-table-json").order.rows).toEqual({
            by: "key",
            direction: "desc",
        });
        expect(model.run("value.remove", { valueId: "a" })).toMatchObject({
            ok: false,
            error: { code: "not_found", path: "/valueId" },
        });
    });

    it("value.set-aggregator keeps the first fields, refuses one that needs more", () => {
        const model = modelOf({
            values: [
                {
                    id: "v",
                    aggregator: "sumOverSum",
                    fields: ["crates", "pickers"],
                },
            ],
        });
        model.run("value.set-aggregator", { valueId: "v", aggregator: "sum" });
        expect(values(model)[0]).toEqual({
            id: "v",
            aggregator: "sum",
            fields: ["crates"],
        });
        model.run("value.set-aggregator", {
            valueId: "v",
            aggregator: "count",
        });
        expect(values(model)[0]?.fields).toEqual([]);
        expect(
            model.run("value.set-aggregator", {
                valueId: "v",
                aggregator: "average",
            }),
        ).toMatchObject({
            ok: false,
            error: { code: "refused" },
        });
        model.run("value.set-aggregator", {
            valueId: "v",
            aggregator: "count",
            options: { x: 1 },
        });
        expect(values(model)[0]?.options).toEqual({ x: 1 });
    });

    it("value.set-fields sets the inputs, as many as the aggregator reads", () => {
        const model = modelOf({
            values: [{ id: "v", aggregator: "sum", fields: ["crates"] }],
        });
        model.run("value.set-fields", { valueId: "v", fields: ["pickers"] });
        expect(values(model)[0]?.fields).toEqual(["pickers"]);
        expect(
            model.can("value.set-fields", { valueId: "v", fields: [] }),
        ).toBe(false);
    });

    it("value.move reorders the values", () => {
        const model = modelOf({
            values: ["a", "b", "c"].map((id) => ({ id, aggregator: "count" })),
        });
        model.run("value.move", { valueId: "a", index: 2 });
        expect(values(model).map((v) => v.id)).toEqual(["b", "c", "a"]);
        model.run("value.move", { valueId: "a", index: 0 });
        expect(values(model).map((v) => v.id)).toEqual(["a", "b", "c"]);
    });

    it("values.set-axis lays the values along the rows or the columns", () => {
        const model = modelOf();
        model.run("values.set-axis", { axis: "rows" });
        expect(model.get("pivot-table-json").valuesAxis).toBe("rows");
    });
});
