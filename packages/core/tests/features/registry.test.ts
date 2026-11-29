import { describe, expect, it } from "vitest";
import { defineFeature } from "../../src/features/define-feature";
import { FEATURE_KEYS, featureOf } from "../../src/features/keys";
import { featuresOf } from "../../src/features/registry";
import { createPivotTableEngine } from "../../src/index";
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

    it("names each feature's engine keys", () => {
        expect(featureOf("engineRun", "grab")).toBe("dragAndDrop");
        expect(featureOf("engineGet", "virtual-window")).toBe("virtualization");
    });

    it("makes a frozen feature whose engine part plugs in at the hook points", () => {
        const seen: string[] = [];
        const highlight = defineFeature<{
            run: { highlight: { on: boolean } };
            engineGet: { highlighted: { payload: undefined; result: boolean } };
        }>({
            name: "highlight",
            engine(kit) {
                let on = false;
                return {
                    run: {
                        highlight: ({ on: next }: { on: boolean }, dry) => {
                            if (!dry) {
                                on = next;
                                kit.changed();
                            }
                            return { ok: true, value: { on: next } };
                        },
                    },
                    get: { highlighted: () => on },
                    is: { lit: () => on },
                    attributes(part, _payload, attributes) {
                        seen.push(part);
                        if (part === "cell" && on) attributes["data-lit"] = "";
                    },
                    styleOf: (request) =>
                        request.part === "head"
                            ? { position: "sticky", insetBlockStart: "0px" }
                            : undefined,
                };
            },
        });
        expect(Object.isFrozen(highlight)).toBe(true);
        const model = modelOf(
            {
                rows: ["orchard"],
                values: [{ id: "s", aggregator: "count", fields: [] }],
            },
            { features: [highlight] },
        );
        const engine = createPivotTableEngine(model);
        expect(engine.get("highlighted")).toBe(false);
        expect(engine.can("highlight", { on: true })).toBe(true);
        expect(engine.get("highlighted")).toBe(false);
        engine.run("highlight", { on: true });
        expect(engine.get("highlighted")).toBe(true);
        expect((engine.is as (key: string) => boolean)("lit")).toBe(true);
        expect(
            engine.get("cell-attributes-by", { row: 0, col: 0 }),
        ).toMatchObject({ "data-lit": "", tabindex: -1 });
        expect(seen).toEqual(["cell"]);
        expect(engine.get("style-by", { part: "head" })).toEqual({
            position: "sticky",
            insetBlockStart: "0px",
        });
        // the model's record is untouched
        expect(
            model.get("cell-attributes-by", { row: 0, col: 0 }),
        ).not.toHaveProperty("data-lit");
    });
});
