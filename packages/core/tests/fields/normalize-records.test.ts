import { describe, expect, it } from "vitest";
import { normalizeRecords } from "../../src/fields/normalize-records";

/** What normalizing gives, records and issue alike. */
const normalized = (input: unknown, path?: string) =>
    normalizeRecords(input, path) as {
        records?: readonly object[];
        issue?: { path: string };
    };

describe("normalizeRecords (D2)", () => {
    it("keeps an array of objects as given, never copied", () => {
        const records = [{ a: 1 }, { a: 2 }];
        expect(normalized(records).records).toBe(records);
    });

    it("turns header rows into objects: a short row padded with missing, a long one truncated", () => {
        expect(
            normalized([
                ["tree", "age", "height"],
                ["oak", 120],
                ["fir", 30, 12, "extra", "more"],
                [],
            ]).records,
        ).toEqual([
            { tree: "oak", age: 120, height: null },
            { tree: "fir", age: 30, height: 12 },
            { tree: null, age: null, height: null },
        ]);
    });

    it("names a header cell by its text", () => {
        expect(
            normalized([
                [1, true],
                ["a", "b"],
            ]).records,
        ).toEqual([{ 1: "a", true: "b" }]);
    });

    it("says which record has the wrong shape", () => {
        expect(normalized([{ a: 1 }, null], "/records").issue).toEqual({
            path: "/records/1",
            message: "must be an object",
        });
        expect(normalized([{ a: 1 }, [1]]).issue?.path).toBe("/1");
        expect(normalized([["h"], { a: 1 }]).issue).toEqual({
            path: "/1",
            message: "must be an array, as the header row is",
        });
        expect(normalized("rows").issue).toEqual({
            path: "",
            message: "must be an array",
        });
    });

    it("reads an empty array as no records", () => {
        expect(normalized([]).records).toEqual([]);
    });
});
