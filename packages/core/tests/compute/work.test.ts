// The work-count tests (D4; behaviour, not budgets): each command recomputes only the stages its
// change feeds, and a read whose inputs did not change keeps its result's identity.
import { beforeEach, describe, expect, it } from "vitest";
import { resetWork, WORK } from "../../src/compute/work";
import { createPivotTableModel } from "../../src/index";
import { HARVEST, modelOf } from "../fixture";

/** Reads everything an adapter renders: the lines, the headers and every cell. */
function render(model: ReturnType<typeof modelOf>) {
    model.get("row-headers");
    model.get("col-headers");
    return model.get("table");
}

function warmModel() {
    const model = modelOf({
        rows: ["orchard", "fruit"],
        cols: ["season"],
        values: [
            { id: "s", aggregator: "sum", fields: ["crates"] },
            { id: "u", aggregator: "countUnique", fields: ["grade"] },
        ],
    });
    render(model);
    resetWork();
    return model;
}

beforeEach(resetWork);

describe("the work each command does", () => {
    it("indexes the records once per record set, on the first read", () => {
        const model = modelOf({
            rows: ["fruit"],
            values: [{ aggregator: "count" }],
        });
        expect(WORK.index).toBe(0);
        render(model);
        render(model);
        expect(WORK.index).toBe(1);
        model.run("records.set", { records: HARVEST.slice(0, 5) });
        render(model);
        model.run("group.toggle", { axis: "rows", key: [] });
        render(model);
        expect(WORK.index).toBe(2);
    });

    it("group.toggle only flattens: no grouping, no accumulator touched", () => {
        const model = warmModel();
        model.run("group.toggle", { axis: "rows", key: ["North"] });
        render(model);
        expect(WORK).toMatchObject({
            index: 0,
            filter: 0,
            group: 0,
            aggregate: 0,
            pushes: 0,
            order: 0,
        });
        expect(WORK.flatten).toBe(1);
    });

    it("value.set-aggregator aggregates that value only, and never regroups", () => {
        const model = warmModel();
        model.run("value.set-aggregator", { valueId: "s", aggregator: "max" });
        render(model);
        expect(WORK).toMatchObject({
            index: 0,
            filter: 0,
            group: 0,
            order: 0,
            flatten: 0,
        });
        expect(WORK.aggregate).toBe(1);
        // every record into its cell, its row and column subtotals and the totals: 3 × 2
        expect(WORK.pushes).toBe(HARVEST.length * 3 * 2);
    });

    it("order.set orders and flattens, and never aggregates again", () => {
        const model = warmModel();
        model.run("order.set", {
            axis: "rows",
            order: { by: "value", valueId: "s", direction: "desc" },
        });
        render(model);
        model.run("order.set", {
            axis: "rows",
            order: { by: "key", direction: "desc" },
        });
        render(model);
        expect(WORK).toMatchObject({
            index: 0,
            group: 0,
            aggregate: 0,
            pushes: 0,
        });
        expect(WORK.order).toBe(2);
    });

    it("a filter regroups and aggregates once per value, never indexes", () => {
        const model = warmModel();
        model.run("filter.toggle-value", { field: "fruit", value: "plum" });
        render(model);
        expect(WORK).toMatchObject({
            index: 0,
            filter: 1,
            group: 2,
            aggregate: 2,
        });
    });

    it("a field moved onto the columns regroups, the rows' trie included (one pass each)", () => {
        const model = warmModel();
        model.run("field.move", { field: "grade", to: { area: "cols" } });
        render(model);
        expect(WORK).toMatchObject({
            index: 0,
            filter: 0,
            group: 1,
            aggregate: 2,
        });
    });

    it("value.add aggregates only the new value", () => {
        const model = warmModel();
        model.run("value.add", { aggregator: "count", fields: [] });
        render(model);
        expect(WORK).toMatchObject({ group: 0, aggregate: 1 });
    });

    it("counts distinct values in linear work (a Set, not a scan)", () => {
        const records = Array.from({ length: 200_000 }, (_, i) => ({
            id: `r${i}`,
        }));
        const model = createPivotTableModel(
            {
                version: 1,
                values: [
                    { id: "u", aggregator: "countUnique", fields: ["id"] },
                ],
            },
            { records },
        );
        expect(
            model.get("cell-by", { rowKey: [], colKey: [], valueId: "u" })
                ?.value,
        ).toBe(200_000);
        expect(WORK.pushes).toBe(200_000);
    });
});

describe("identity across commands", () => {
    it("keeps every read that a command did not feed", () => {
        const model = warmModel();
        const before = {
            rows: model.get("visible-rows"),
            cols: model.get("visible-cols"),
            colHeaders: model.get("col-headers"),
            fields: model.get("fields"),
            values: model.get("field-values-by", { field: "fruit" }),
            cell: model.get("cell-by", {
                rowKey: ["North"],
                colKey: [2024],
                valueId: "s",
            }),
            unique: model.get("cell-by", {
                rowKey: ["North"],
                colKey: [2024],
                valueId: "u",
            }),
        };
        model.run("group.toggle", { axis: "rows", key: ["South"] });
        expect(model.get("visible-cols")).toBe(before.cols);
        expect(model.get("col-headers")).toBe(before.colHeaders);
        expect(model.get("fields")).toBe(before.fields);
        expect(model.get("field-values-by", { field: "fruit" })).toBe(
            before.values,
        );
        expect(
            model.get("cell-by", {
                rowKey: ["North"],
                colKey: [2024],
                valueId: "s",
            }),
        ).toBe(before.cell);
        // the lines above the collapsed group keep theirs
        expect(model.get("visible-rows")[0]).toBe(before.rows[0]);
        expect(model.get("visible-rows")).not.toBe(before.rows);

        model.run("value.set-aggregator", { valueId: "s", aggregator: "min" });
        expect(
            model.get("cell-by", {
                rowKey: ["North"],
                colKey: [2024],
                valueId: "u",
            }),
        ).toBe(before.unique);
        expect(model.get("visible-cols")).toBe(before.cols);

        model.run("layout.set", { rowLayout: "compact" });
        expect(model.get("visible-cols")).toBe(before.cols);
    });

    it("keeps the table while nothing it shows changed", () => {
        const model = warmModel();
        const table = model.get("table");
        model.run("filter.clear", {});
        model.run("records.set", { records: model.get("records") });
        expect(model.get("table")).toBe(table);
    });
});
