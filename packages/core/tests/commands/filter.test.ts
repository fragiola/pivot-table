import { describe, expect, it } from "vitest";
import { modelOf } from "../fixture";

const filters = (model: ReturnType<typeof modelOf>) =>
    model.get("pivot-table-json").filters;

describe("the filter commands", () => {
    it("filter.set sets an exclusion or an inclusion, an empty exclusion being none", () => {
        const model = modelOf();
        model.run("filter.set", { field: "fruit", exclude: ["plum", "plum"] });
        model.run("filter.set", { field: "grade", include: [null] });
        expect(filters(model)).toEqual({
            fruit: { exclude: ["plum"] },
            grade: { include: [null] },
        });
        model.run("filter.set", { field: "fruit", exclude: [] });
        expect(filters(model)).toEqual({ grade: { include: [null] } });
    });

    it("filter.set takes exactly one of exclude and include", () => {
        const model = modelOf();
        expect(
            model.run("filter.set", { field: "fruit" } as never),
        ).toMatchObject({
            ok: false,
            error: { code: "invalid_payload" },
        });
        expect(
            model.run("filter.set", {
                field: "fruit",
                exclude: [],
                include: [],
            } as never),
        ).toMatchObject({ ok: false, error: { code: "invalid_payload" } });
    });

    it("filter.toggle-value leaves a value out, then brings it back", () => {
        const model = modelOf();
        model.run("filter.toggle-value", { field: "fruit", value: "pear" });
        expect(filters(model)).toEqual({ fruit: { exclude: ["pear"] } });
        model.run("filter.toggle-value", { field: "fruit", value: "pear" });
        expect(filters(model)).toEqual({});
    });

    it("filter.toggle-value toggles within an inclusion", () => {
        const model = modelOf({ filters: { fruit: { include: ["pear"] } } });
        model.run("filter.toggle-value", { field: "fruit", value: "plum" });
        expect(filters(model)).toEqual({
            fruit: { include: ["pear", "plum"] },
        });
        model.run("filter.toggle-value", { field: "fruit", value: "pear" });
        model.run("filter.toggle-value", { field: "fruit", value: "plum" });
        expect(filters(model)).toEqual({ fruit: { include: [] } });
    });

    it("filter.only keeps one value", () => {
        const model = modelOf({ rows: ["fruit"] });
        model.run("filter.only", { field: "fruit", value: "apple" });
        expect(model.get("visible-rows").map((line) => line.key)).toEqual([
            ["apple"],
            [],
        ]);
    });

    it("filter.clear drops one filter, or every one", () => {
        const model = modelOf({
            filters: {
                fruit: { exclude: ["pear"] },
                grade: { include: ["A"] },
            },
        });
        expect(model.run("filter.clear", { field: "fruit" })).toEqual({
            ok: true,
            value: { fields: ["fruit"] },
        });
        expect(model.run("filter.clear", {})).toEqual({
            ok: true,
            value: { fields: ["grade"] },
        });
        expect(filters(model)).toEqual({});
    });

    it("says not_found for a field the model does not know", () => {
        expect(
            modelOf().run("filter.only", { field: "ghost", value: 1 }),
        ).toMatchObject({
            ok: false,
            error: { code: "not_found" },
        });
    });
});
