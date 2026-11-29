// Type fixtures (compiled by `pnpm typecheck`, never run): the engine's verbs are typed by its own
// keys and by its model's features, and `@ts-expect-error` marks what must not compile.
import { dragAndDrop } from "../../src/features/drag-and-drop/index";
import { virtualization } from "../../src/features/virtualization/index";
import { createPivotTableEngine, createPivotTableModel } from "../../src/index";

export function engineFixtures() {
    const bare = createPivotTableEngine(
        createPivotTableModel({ version: 1 }, { records: [] }),
    );
    bare.run("focus", { rowIndex: 1, colIndex: 0 });
    // @ts-expect-error: a position has both indexes
    bare.run("focus", { rowIndex: 1 });
    // @ts-expect-error: the feature is not installed
    bare.run("grab", { field: "x" });
    // @ts-expect-error: the feature is not installed
    bare.get("virtual-window");
    bare.get("active")?.rowIndex satisfies number | undefined;
    bare.get("cell-attributes-by", { row: 0, col: 0 }).role;
    // @ts-expect-error: the model's reads that are not attributes stay the model's
    bare.get("table");
    bare.subscribe((a) => a.kind satisfies string);

    const full = createPivotTableEngine(
        createPivotTableModel(
            { version: 1 },
            { records: [], features: [dragAndDrop(), virtualization()] },
        ),
    );
    full.run("grab", { field: "x" });
    full.run("drop");
    full.get("drag")?.to?.area satisfies
        | "unused"
        | "rows"
        | "cols"
        | "values"
        | undefined;
    full.get("virtual-window").rows.start satisfies number;
    // @ts-expect-error: a drop takes no payload
    full.run("drop", { field: "x" });
}
