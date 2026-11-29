import { describe, expect, it } from "vitest";
import { modelOf } from "../fixture";

describe("records.set", () => {
    it("replaces the records in one event, the configuration kept", () => {
        const model = modelOf({
            rows: ["fruit"],
            filters: { fruit: { exclude: ["fig"] } },
            values: [{ id: "c", aggregator: "count" }],
        });
        const events: string[] = [];
        model.subscribe((event) => events.push(event.command));
        const result = model.run("records.set", {
            records: [{ fruit: "fig" }, { fruit: "kiwi" }, { fruit: "kiwi" }],
        });
        expect(result).toEqual({ ok: true, value: { count: 3 } });
        expect(events).toEqual(["records.set"]);
        expect(model.get("visible-rows").map((line) => line.key)).toEqual([
            ["kiwi"],
            [],
        ]);
        expect(
            model.get("cell-by", { rowKey: [], colKey: [], valueId: "c" })
                ?.value,
        ).toBe(2);
    });

    it("takes header rows", () => {
        const model = modelOf({ rows: ["k"] });
        model.run("records.set", { records: [["k"], ["a"], ["b"]] });
        expect(model.get("records")).toEqual([{ k: "a" }, { k: "b" }]);
    });

    it("checks each record's shape, not every value", () => {
        const model = modelOf();
        expect(
            model.run("records.set", { records: [{ a: 1 }, 7] } as never),
        ).toMatchObject({
            ok: false,
            error: { code: "invalid_payload", path: "/records/1" },
        });
        expect(
            model.dispatch({
                command: "records.set",
                payload: { records: "x" },
            }),
        ).toMatchObject({
            ok: false,
            error: { code: "invalid_payload", path: "/records" },
        });
        expect(model.get("records")).toHaveLength(12);
    });
});
