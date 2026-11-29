// @vitest-environment jsdom
// The bare and stress fixtures (D10, `../guidelines/architecture/features.md`): the same table with
// no feature installed and with every feature, driven by the same keys. The bare one refuses the
// features' keys naming them; the stress one does everything, with the same render and commit
// counts for the keys both have.
import { afterEach, describe, expect, it } from "vitest";
import { dragAndDrop } from "../../src/features/drag-and-drop/index";
import { virtualization } from "../../src/features/virtualization/index";
import { createPivotTableEngine, type PivotTableEngine } from "../../src/index";
import { render } from "../engine/render";
import { modelOf } from "../fixture";

const json = {
    rows: ["orchard", "fruit"],
    cols: ["season"],
    values: [{ id: "s", aggregator: "sum", fields: ["crates"] }],
};

const fixtures = {
    bare: () => modelOf(json),
    stress: () =>
        modelOf(json, {
            features: [
                dragAndDrop(),
                virtualization({
                    rowSize: 24,
                    colSize: 80,
                    initialViewport: { width: 2000, height: 2000 },
                }),
            ],
        }),
};

let views: ReturnType<typeof render>[] = [];
afterEach(() => {
    for (const view of views) view.destroy();
    views = [];
});

function drive(model: ReturnType<typeof modelOf>) {
    const engine = createPivotTableEngine(model) as PivotTableEngine;
    const view = render(engine);
    views.push(view);
    let commits = 0;
    model.subscribe(() => commits++);
    view.at(2, 1)?.focus();
    const before = view.renders();
    const focused = ["ArrowRight", "ArrowDown", "ArrowLeft", "Home"].map(
        (key) => {
            view.press(key);
            return view.focused();
        },
    );
    view.at(1, 0)?.focus();
    view.press("Enter");
    return {
        engine,
        view,
        focused,
        renders: view.renders() - before,
        commits,
    };
}

describe("the fixtures", () => {
    it("bare: the keyboard and the focus, and the features' keys refused, named", () => {
        const model = fixtures.bare();
        const { engine, focused } = drive(model);
        expect(focused).toEqual([
            [2, 2],
            [3, 2],
            [3, 1],
            [3, 0],
        ]);
        const run = engine.run as (key: string, payload?: unknown) => unknown;
        for (const [key, feature] of [
            ["grab", "dragAndDrop"],
            ["drop", "dragAndDrop"],
            ["cancel-drag", "dragAndDrop"],
        ] as const) {
            expect(run(key, { field: "fruit" })).toMatchObject({
                ok: false,
                error: {
                    code: "not_found",
                    message: `"${key}" requires the ${feature}() feature`,
                },
            });
        }
        const field = engine.get("field-attributes-by", { field: "fruit" });
        expect(field?.tabindex).toBe(undefined);
        expect(engine.get("style-by", { part: "head" })).toBe(undefined);
    });

    it("stress: every feature, the same counts for the same keys", () => {
        const bare = drive(fixtures.bare());
        const stress = drive(fixtures.stress());
        expect(stress.focused).toEqual(bare.focused);
        expect(stress.commits).toBe(bare.commits);
        expect(stress.renders).toBe(bare.renders);
        // and what only it has
        expect(
            stress.engine.get("field-attributes-by", { field: "fruit" }),
        ).toMatchObject({ tabindex: 0 });
        const run = stress.engine.run as unknown as (
            key: string,
            payload?: unknown,
        ) => { ok: boolean };
        expect(run("grab", { field: "fruit" }).ok).toBe(true);
        expect(run("cancel-drag").ok).toBe(true);
        const table = stress.view.root.querySelector("table");
        expect(table?.getAttribute("aria-rowcount")).toBe(
            String(stress.engine.adapter.model.get("grid").rowCount),
        );
    });
});
