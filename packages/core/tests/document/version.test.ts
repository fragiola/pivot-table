import { describe, expect, it } from "vitest";
import { PIVOT_TABLE_DOCUMENT_VERSION } from "../../src/index";

describe("the document version", () => {
    it("is 1, from the root entry", () => {
        expect(PIVOT_TABLE_DOCUMENT_VERSION).toBe(1);
    });
});
