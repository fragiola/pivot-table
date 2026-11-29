// The computation's hot paths (D4), reported: a load (index, group, aggregate, order, flatten), a
// regroup (a filter), a re-aggregation (an aggregator change), an order and a flatten (a collapse),
// over 100,000 records. A report, never a gate: the work-count tests guard the behaviour.
import { describe, test } from "vitest";
import { createPivotTableModel } from "../../src/index";
import { report } from "../bench/report";

const REGIONS = ["North", "South", "East", "West", "Centre"];
const records = Array.from({ length: 100_000 }, (_, i) => ({
    region: REGIONS[i % 5],
    store: `store ${i % 40}`,
    month: (i % 12) + 1,
    year: 2020 + (i % 6),
    units: (i * 7) % 50,
    price: (i % 13) + 0.5,
}));

const json = {
    version: 1 as const,
    rows: ["region", "store"],
    cols: ["year", "month"],
    values: [
        { id: "units", aggregator: "sum", fields: ["units"] },
        { id: "avg", aggregator: "average", fields: ["price"] },
    ],
};

/** A model over the records, every read an adapter makes done once. */
function warm() {
    const model = createPivotTableModel(json, { records });
    model.get("table");
    return model;
}

describe("the computation's hot paths, 100,000 records", () => {
    test("load: index, group, aggregate, order and flatten", async ({
        bench,
    }) => {
        report("load and render", await bench("load", () => warm()).run());
    });

    test("regroup: a filter toggled", async ({ bench }) => {
        const model = warm();
        const result = await bench("regroup", () => {
            model.run("filter.toggle-value", {
                field: "region",
                value: "East",
            });
            model.get("table");
        }).run();
        report("regroup (filter.toggle-value)", result);
    });

    test("re-aggregate: an aggregator changed", async ({ bench }) => {
        const model = warm();
        let n = 0;
        const result = await bench("re-aggregate", () => {
            model.run("value.set-aggregator", {
                valueId: "units",
                aggregator: ++n % 2 ? "max" : "sum",
            });
            model.get("table");
        }).run();
        report("re-aggregate (value.set-aggregator)", result);
    });

    test("order: by a value's totals, then back", async ({ bench }) => {
        const model = warm();
        let n = 0;
        const result = await bench("order", () => {
            model.run("order.set", {
                axis: "rows",
                order:
                    ++n % 2
                        ? { by: "value", valueId: "units", direction: "desc" }
                        : { by: "key", direction: "asc" },
            });
            model.get("table");
        }).run();
        report("order (order.set)", result);
    });

    test("flatten: a group collapsed and expanded", async ({ bench }) => {
        const model = warm();
        const result = await bench("flatten", () => {
            model.run("group.toggle", { axis: "rows", key: ["North"] });
            model.get("table");
        }).run();
        report("flatten (group.toggle)", result);
    });
});
