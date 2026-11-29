import { describe, expect, it } from "vitest";
import { modelOf } from "../fixture";

const doc = (model: ReturnType<typeof modelOf>) =>
    model.get("pivot-table-json");

describe("order, totals and layout", () => {
    it("order.set orders an axis by key or by a value", () => {
        const model = modelOf({ values: [{ id: "s", aggregator: "count" }] });
        model.run("order.set", {
            axis: "cols",
            order: { by: "value", valueId: "s", direction: "desc" },
        });
        expect(doc(model).order.cols).toEqual({
            by: "value",
            valueId: "s",
            direction: "desc",
        });
        expect(
            model.run("order.set", {
                axis: "rows",
                order: { by: "value", valueId: "x", direction: "asc" },
            }),
        ).toMatchObject({
            ok: false,
            error: { code: "not_found", path: "/order/valueId" },
        });
        expect(
            model.run("order.set", {
                axis: "rows",
                order: { by: "key", direction: "up" },
            } as never),
        ).toMatchObject({ ok: false, error: { code: "invalid_payload" } });
    });

    it("order.set keeps the document when the order is the same", () => {
        const model = modelOf();
        const before = doc(model);
        model.run("order.set", {
            axis: "rows",
            order: { by: "key", direction: "asc" },
        });
        expect(doc(model)).toBe(before);
    });

    it("totals.set changes the totals given, and returns them all", () => {
        const model = modelOf();
        expect(model.run("totals.set", { subtotals: false })).toEqual({
            ok: true,
            value: { rows: true, cols: true, subtotals: false },
        });
        expect(doc(model).totals).toEqual({
            rows: true,
            cols: true,
            subtotals: false,
        });
    });

    it("layout.set switches the row layout", () => {
        const model = modelOf({ rows: ["orchard", "fruit"] });
        model.run("layout.set", { rowLayout: "tabular" });
        expect(doc(model).rowLayout).toBe("tabular");
        expect(model.get("visible-rows")[0]?.kind).toBe("leaf");
    });
});
