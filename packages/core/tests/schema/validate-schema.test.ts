import { describe, expect, it } from "vitest";
import {
    anyOf,
    arr,
    id,
    num,
    obj,
    oneOf,
    record,
    scalar,
} from "../../src/schema/schema-builders";
import { validateSchema } from "../../src/schema/validate-schema";

describe("validateSchema", () => {
    it("accepts a value that fits, building no issue", () => {
        expect(
            validateSchema(
                { a: "x", b: [1, 2] },
                obj({ a: id(), b: arr(num()) }),
            ),
        ).toEqual([]);
    });

    it("reports each issue at its JSON path", () => {
        expect(
            validateSchema(
                { a: "", b: [1, "2"], c: true },
                obj({ a: id(), b: arr(num()) }),
            ),
        ).toEqual([
            { path: "/a", message: "must not be empty" },
            { path: "/b/1", message: "must be a number" },
            { path: "/c", message: "is not allowed" },
        ]);
    });

    it("refuses NaN and the infinities as numbers", () => {
        expect(validateSchema(Number.NaN, num())).toHaveLength(1);
        expect(validateSchema(Number.POSITIVE_INFINITY, num())).toHaveLength(1);
    });

    it("checks every key of a record against its value schema", () => {
        const schema = record(obj({ n: num() }));
        expect(validateSchema({ x: { n: 1 }, y: { n: 2 } }, schema)).toEqual(
            [],
        );
        expect(validateSchema({ x: { n: "1" } }, schema)).toEqual([
            { path: "/x/n", message: "must be a number" },
        ]);
    });

    it("takes the first branch of anyOf that fits, else the closest one's issues", () => {
        const schema = anyOf(
            obj({ by: oneOf("key") }),
            obj({ by: oneOf("value"), valueId: id() }),
        );
        expect(validateSchema({ by: "value", valueId: "v" }, schema)).toEqual(
            [],
        );
        expect(validateSchema({ by: "value" }, schema)).toHaveLength(1);
        expect(validateSchema(3, schema)).toEqual([
            { path: "", message: "does not match any allowed shape" },
        ]);
    });

    it("knows a scalar: a string, a number, a boolean or null", () => {
        for (const value of ["a", 1, false, null]) {
            expect(validateSchema(value, scalar())).toEqual([]);
        }
        expect(validateSchema({}, scalar())).toHaveLength(1);
        expect(validateSchema([1], scalar())).toHaveLength(1);
    });
});
