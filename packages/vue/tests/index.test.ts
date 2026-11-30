import { readFileSync } from "node:fs";
import { join } from "node:path";
import * as core from "@fragiola/pivot-table";
import * as coreStats from "@fragiola/pivot-table/aggregators/stats";
import * as coreDerive from "@fragiola/pivot-table/derive";
import * as coreDrag from "@fragiola/pivot-table/drag-and-drop";
import * as coreExport from "@fragiola/pivot-table/export";
import * as coreVirtual from "@fragiola/pivot-table/virtualization";
import { describe, expect, it } from "vitest";
import * as stats from "../src/aggregators/stats";
import * as derive from "../src/derive";
import * as dragAndDrop from "../src/drag-and-drop";
import * as exported from "../src/export";
import * as vue from "../src/index";
import * as virtual from "../src/virtualization";

const read = (path: string) =>
    readFileSync(join(import.meta.dirname, "..", path), "utf-8");

/** The package's own runtime exports, and the primitives of the namespace: the documented API. */
const OWN = [
    "PivotTable",
    "createPivotTableRef",
    "typedPivotTable",
    "useCell",
    "useField",
    "useFieldFilter",
    "useGroupToggle",
    "useHeaderCell",
    "useOrderControl",
    "usePivotTable",
    "usePivotTableRef",
    "usePivotTableState",
    "useValue",
    "useValueControls",
];
const PRIMITIVES = [
    "Area",
    "Areas",
    "Body",
    "Cell",
    "Cols",
    "Corner",
    "Field",
    "Head",
    "HeaderCell",
    "Root",
    "Row",
    "Rows",
    "Table",
    "Value",
];

/** Every runtime export of `entry` is `source`'s, the same value. */
const mirrors = (entry: object, source: object) => {
    for (const [name, value] of Object.entries(source)) {
        expect((entry as Record<string, unknown>)[name], name).toBe(value);
    }
};

describe("@fragiola/pivot-table-vue", () => {
    it("re-exports the whole core, identical", () => {
        expect(read("src/index.ts")).toMatch(
            /^export \* from "@fragiola\/pivot-table";$/m,
        );
        mirrors(vue, core);
    });

    it("exports exactly the documented runtime API besides the core", () => {
        const own = Object.keys(vue).filter((name) => !(name in core));
        expect(own.sort()).toEqual([...OWN].sort());
        expect(Object.keys(vue.PivotTable).sort()).toEqual(PRIMITIVES);
    });

    it("mirrors the core's subpaths, with the adapter's parts on the features'", () => {
        const pkg = JSON.parse(read("package.json")) as { exports: object };
        const corePkg = JSON.parse(read("../core/package.json")) as {
            exports: object;
        };
        expect(Object.keys(pkg.exports)).toEqual(Object.keys(corePkg.exports));
        mirrors(stats, coreStats);
        mirrors(derive, coreDerive);
        mirrors(exported, coreExport);
        mirrors(dragAndDrop, coreDrag);
        mirrors(virtual, coreVirtual);
        expect(
            Object.keys(dragAndDrop).filter((name) => !(name in coreDrag)),
        ).toEqual(["DragPreview", "DropIndicator"]);
        expect(
            Object.keys(virtual).filter((name) => !(name in coreVirtual)),
        ).toEqual(["useVirtualWindow"]);
    });
});
