import { describe, expect, it } from "vitest";
import { FEATURE_KEYS, featureOf } from "../../src/features/keys";
import { featuresOf } from "../../src/features/registry";
import { modelOf } from "../fixture";

describe("the feature registry (D10)", () => {
    it("names the opt-in features", () => {
        expect(Object.keys(FEATURE_KEYS)).toEqual([
            "dragAndDrop",
            "virtualization",
        ]);
    });

    it("keeps a model's features, fixed at creation", () => {
        const one = { name: "dragAndDrop" };
        const model = modelOf({}, { features: [one] });
        expect(featuresOf(model)).toEqual([one]);
        expect(Object.isFrozen(featuresOf(model))).toBe(true);
        expect(featuresOf(modelOf())).toEqual([]);
        expect(featuresOf({})).toEqual([]);
    });

    it("fails at creation on a missing requirement, naming both", () => {
        expect(() =>
            modelOf(
                {},
                { features: [{ name: "x", requires: ["virtualization"] }] },
            ),
        ).toThrow(
            'feature "x" requires feature "virtualization": install it too',
        );
        expect(
            modelOf(
                {},
                { features: [{ name: "x", requires: ["y"] }, { name: "y" }] },
            ),
        ).toBeTruthy();
    });

    it("fails on a feature installed twice", () => {
        expect(() =>
            modelOf({}, { features: [{ name: "x" }, { name: "x" }] }),
        ).toThrow("installed twice");
    });

    it("finds the feature that owns a key, none for the core's", () => {
        expect(featureOf("commands", "field.move")).toBe(undefined);
    });
});
