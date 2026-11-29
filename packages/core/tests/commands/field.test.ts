import { describe, expect, it } from "vitest";
import { modelOf } from "../fixture";

const doc = (model: ReturnType<typeof modelOf>) =>
    model.get("pivot-table-json");

describe("field.move", () => {
    it("puts a field on an axis at an index, the end by default", () => {
        const model = modelOf({ rows: ["orchard"] });
        expect(
            model.run("field.move", {
                field: "fruit",
                to: { area: "rows", index: 0 },
            }),
        ).toEqual({
            ok: true,
            value: { field: "fruit" },
        });
        model.run("field.move", { field: "season", to: { area: "rows" } });
        expect(doc(model).rows).toEqual(["fruit", "orchard", "season"]);
    });

    it("moves a field between the axes and out of both", () => {
        const model = modelOf({ rows: ["orchard", "fruit"] });
        model.run("field.move", { field: "orchard", to: { area: "cols" } });
        expect([doc(model).rows, doc(model).cols]).toEqual([
            ["fruit"],
            ["orchard"],
        ]);
        model.run("field.move", { field: "orchard", to: { area: "unused" } });
        expect([doc(model).rows, doc(model).cols]).toEqual([["fruit"], []]);
    });

    it("reorders within an axis, an index past the end meaning the end", () => {
        const model = modelOf({ cols: ["orchard", "fruit", "season"] });
        model.run("field.move", {
            field: "orchard",
            to: { area: "cols", index: 9 },
        });
        expect(doc(model).cols).toEqual(["fruit", "season", "orchard"]);
    });

    it("refuses a hidden field and an area the field does not allow", () => {
        const model = modelOf(
            {},
            {
                fields: [
                    { name: "pickers", hidden: true },
                    { name: "crates", areas: ["values"] },
                ],
            },
        );
        expect(
            model.run("field.move", { field: "pickers", to: { area: "rows" } }),
        ).toMatchObject({
            ok: false,
            error: { code: "refused", path: "/to/area" },
        });
        expect(
            model.check("field.move", {
                field: "crates",
                to: { area: "cols" },
            }),
        ).toMatchObject({
            ok: false,
            error: {
                code: "refused",
                message: 'field "crates" is not allowed in cols',
            },
        });
        expect(
            model.can("field.move", {
                field: "crates",
                to: { area: "unused" },
            }),
        ).toBe(true);
    });

    it("says not_found for a field the model does not know", () => {
        expect(
            modelOf().run("field.move", {
                field: "ghost",
                to: { area: "rows" },
            }),
        ).toMatchObject({
            ok: false,
            error: { code: "not_found", path: "/field" },
        });
    });

    it("keeps a collapsed group only while the fields above it stay", () => {
        const model = modelOf({
            rows: ["orchard", "fruit", "season"],
            collapsed: { rows: [["North"], ["North", "apple"]] },
        });
        model.run("field.move", { field: "season", to: { area: "cols" } });
        expect(doc(model).collapsed.rows).toEqual([["North"]]);
        model.run("field.move", {
            field: "fruit",
            to: { area: "rows", index: 0 },
        });
        expect(doc(model).collapsed.rows).toEqual([]);
    });

    it("changes nothing, and tells no one, when the field is already there", () => {
        const model = modelOf({ rows: ["orchard"] });
        const before = doc(model);
        let events = 0;
        model.subscribe(() => events++);
        model.run("field.move", {
            field: "orchard",
            to: { area: "rows", index: 0 },
        });
        model.run("field.move", { field: "fruit", to: { area: "unused" } });
        expect(doc(model)).toBe(before);
        expect(events).toBe(0);
    });
});
