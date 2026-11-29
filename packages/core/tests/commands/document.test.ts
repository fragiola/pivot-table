// document.set (the controlled adapters' command): the whole configuration replaced, checked as a
// loaded one, its unchanged parts kept so that only the stages they feed run again.
import { describe, expect, it } from "vitest";
import { WORK } from "../../src/compute/work";
import type { PivotTableDocumentJson } from "../../src/index";
import { modelOf } from "../fixture";

const json: PivotTableDocumentJson = {
    version: 1,
    rows: ["orchard"],
    cols: ["season"],
    values: [{ id: "s", aggregator: "sum", fields: ["crates"] }],
};

describe("document.set", () => {
    it("replaces the configuration in one event, defaults filled and ids generated", () => {
        const model = modelOf(json);
        const events: string[] = [];
        model.subscribe((event) => events.push(event.command));
        const result = model.run("document.set", {
            document: {
                version: 1,
                rows: ["fruit"],
                values: [{ aggregator: "count" }],
            },
        });
        expect(result).toEqual({ ok: true, value: { valueIds: ["v1"] } });
        expect(events).toEqual(["document.set"]);
        const doc = model.get("pivot-table-json");
        expect(doc.rows).toEqual(["fruit"]);
        expect(doc.cols).toEqual([]);
        expect(doc.rowLayout).toBe("compact");
        expect(Object.isFrozen(doc.values[0])).toBe(true);
    });

    it("keeps the unchanged parts, and is no change for an equal document", () => {
        const model = modelOf(json);
        const before = model.get("pivot-table-json");
        const events: string[] = [];
        model.subscribe((event) => events.push(event.command));
        // an equal document from storage: no event, the same document
        expect(
            model.run("document.set", {
                document: JSON.parse(JSON.stringify(before)),
            }).ok,
        ).toBe(true);
        expect(events).toEqual([]);
        expect(model.get("pivot-table-json")).toBe(before);
        model.get("table");
        const grouped = WORK.group;
        const aggregated = WORK.aggregate;
        model.run("document.set", {
            document: {
                ...JSON.parse(JSON.stringify(before)),
                rowLayout: "tabular",
            },
        });
        const after = model.get("pivot-table-json");
        expect(after.rows).toBe(before.rows);
        expect(after.values).toBe(before.values);
        model.get("table");
        // a layout change regroups and aggregates nothing
        expect(WORK.group).toBe(grouped);
        expect(WORK.aggregate).toBe(aggregated);
    });

    it("refuses an invalid document with its issues, the configuration kept", () => {
        const model = modelOf(json);
        const before = model.get("pivot-table-json");
        const result = model.run("document.set", {
            document: {
                version: 1,
                rows: ["orchard"],
                cols: ["orchard"],
                values: [{ id: "s", aggregator: "nope" }],
            },
        });
        expect(result).toMatchObject({
            ok: false,
            error: { code: "invalid_payload", path: "/document/values/0" },
        });
        expect(
            result.ok ? [] : result.error.issues?.map((issue) => issue.path),
        ).toEqual(["/document/values/0", "/document/cols/0"]);
        expect(model.get("pivot-table-json")).toBe(before);
        expect(
            model.run("document.set", { document: { version: 2 } } as never).ok,
        ).toBe(false);
    });
});
