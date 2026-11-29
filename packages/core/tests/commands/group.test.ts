import { describe, expect, it } from "vitest";
import { modelOf } from "../fixture";

const collapsed = (model: ReturnType<typeof modelOf>) =>
    model.get("pivot-table-json").collapsed;
const json = { rows: ["orchard", "fruit", "season"], cols: ["grade"] };

describe("expand and collapse", () => {
    it("group.toggle collapses a group, then expands it", () => {
        const model = modelOf(json);
        expect(
            model.run("group.toggle", { axis: "rows", key: ["North"] }),
        ).toEqual({
            ok: true,
            value: { collapsed: true },
        });
        expect(
            model.is("group-collapsed", { axis: "rows", key: ["North"] }),
        ).toBe(true);
        expect(
            model.run("group.toggle", { axis: "rows", key: ["North"] }),
        ).toEqual({
            ok: true,
            value: { collapsed: false },
        });
        expect(collapsed(model).rows).toEqual([]);
    });

    it("refuses the grand total and a leaf; not_found for a group the grouping lacks", () => {
        const model = modelOf(json);
        expect(
            model.run("group.toggle", { axis: "rows", key: [] }),
        ).toMatchObject({
            ok: false,
            error: { code: "refused" },
        });
        expect(
            model.run("group.toggle", {
                axis: "rows",
                key: ["North", "apple", 2024],
            }),
        ).toMatchObject({
            ok: false,
            error: {
                code: "refused",
                message: "a leaf group cannot be collapsed",
            },
        });
        expect(
            model.run("group.toggle", { axis: "cols", key: ["A"] }),
        ).toMatchObject({
            ok: false,
            error: { code: "refused" },
        });
        expect(
            model.run("group.toggle", { axis: "rows", key: ["East"] }),
        ).toMatchObject({
            ok: false,
            error: { code: "not_found" },
        });
    });

    it("group.set-collapsed sets the state, doing nothing when it already holds", () => {
        const model = modelOf(json);
        model.run("group.set-collapsed", {
            axis: "rows",
            key: ["North", "pear"],
            collapsed: true,
        });
        const once = collapsed(model);
        model.run("group.set-collapsed", {
            axis: "rows",
            key: ["North", "pear"],
            collapsed: true,
        });
        expect(collapsed(model)).toBe(once);
        model.run("group.set-collapsed", {
            axis: "rows",
            key: ["North", "pear"],
            collapsed: false,
        });
        expect(collapsed(model).rows).toEqual([]);
    });

    it("keeps a collapsed group a filter hides, and expanding it still works", () => {
        const model = modelOf({
            ...json,
            collapsed: { rows: [["North"]] },
            filters: { orchard: { include: ["South"] } },
        });
        expect(
            model.is("group-collapsed", { axis: "rows", key: ["North"] }),
        ).toBe(true);
        expect(
            model.run("group.set-collapsed", {
                axis: "rows",
                key: ["North"],
                collapsed: false,
            }).ok,
        ).toBe(true);
    });

    it("groups.collapse-all collapses a level, or every level", () => {
        const model = modelOf(json);
        expect(
            model.run("groups.collapse-all", { axis: "rows", level: 1 }),
        ).toEqual({
            ok: true,
            value: { count: 6 },
        });
        expect(collapsed(model).rows.every((key) => key.length === 2)).toBe(
            true,
        );
        expect(model.run("groups.collapse-all", { axis: "rows" })).toEqual({
            ok: true,
            value: { count: 2 },
        });
        expect(model.get("visible-rows").map((line) => line.key)).toEqual([
            ["North"],
            ["South"],
            [],
        ]);
        expect(
            model.run("groups.collapse-all", { axis: "rows", level: 2 }),
        ).toMatchObject({
            ok: false,
            error: { code: "refused" },
        });
    });

    it("groups.expand-all expands every group of an axis", () => {
        const model = modelOf({
            ...json,
            collapsed: { rows: [["North"], ["South", "pear"]] },
        });
        expect(model.run("groups.expand-all", { axis: "rows" })).toEqual({
            ok: true,
            value: { count: 2 },
        });
        expect(collapsed(model).rows).toEqual([]);
    });
});
