import { describe, expect, it } from "vitest";
import { naturalCompare } from "../../src/index";

const sorted = (values: (string | number | boolean | null)[]) =>
    values.slice().sort(naturalCompare);

describe("naturalCompare", () => {
    it("puts numbers before strings, booleans after, and the missing bucket last", () => {
        expect(sorted([null, "kiwi", true, 3, "fig", false, -1])).toEqual([
            -1,
            3,
            "fig",
            "kiwi",
            false,
            true,
            null,
        ]);
    });

    it("compares digit runs as numbers", () => {
        expect(sorted(["bay 10", "bay 9", "bay 100", "bay 1"])).toEqual([
            "bay 1",
            "bay 9",
            "bay 10",
            "bay 100",
        ]);
        expect(sorted(["2b", "10a", "2a"])).toEqual(["2a", "2b", "10a"]);
    });

    it("folds case first, with a stable order for equal folds", () => {
        expect(sorted(["beta", "Alpha", "alpha", "Beta"])).toEqual([
            "Alpha",
            "alpha",
            "Beta",
            "beta",
        ]);
    });

    it("puts the shorter of two equal numbers first", () => {
        expect(sorted(["x07", "x7", "x007"])).toEqual(["x7", "x07", "x007"]);
    });

    it("orders numbers by value, not as text", () => {
        expect(sorted([10, 9, 1.5, -20])).toEqual([-20, 1.5, 9, 10]);
    });
});
