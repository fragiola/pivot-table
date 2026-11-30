// The package's public surface: the whole core re-exported (identical, no local name shadowing
// one), exactly the documented runtime API besides it, and the core's subpaths mirrored as
// secondary entry points, with the adapter's parts on the features' (packages/react's and
// packages/vue's index tests in Angular).
import { readFileSync } from "node:fs";
import { join } from "node:path";
import * as core from "@fragiola/pivot-table";
import * as coreStats from "@fragiola/pivot-table/aggregators/stats";
import * as coreDerive from "@fragiola/pivot-table/derive";
import * as coreDrag from "@fragiola/pivot-table/drag-and-drop";
import * as coreExport from "@fragiola/pivot-table/export";
import * as coreVirtual from "@fragiola/pivot-table/virtualization";
import { describe, expect, it } from "vitest";
import * as stats from "../aggregators/stats/public-api";
import * as derive from "../derive/public-api";
import * as dragAndDrop from "../drag-and-drop/public-api";
import * as exported from "../export/public-api";
import * as angular from "../src/public-api";
import * as virtual from "../virtualization/public-api";

const read = (path: string) =>
    readFileSync(join(import.meta.dirname, "..", path), "utf-8");

/** The package's own runtime exports: the documented API. */
const OWN = [
    "PIVOT_TABLE",
    "PivotTableArea",
    "PivotTableAreaItem",
    "PivotTableAreas",
    "PivotTableBody",
    "PivotTableCell",
    "PivotTableCols",
    "PivotTableCorner",
    "PivotTableField",
    "PivotTableGroupToggle",
    "PivotTableHead",
    "PivotTableHeaderCell",
    "PivotTableRoot",
    "PivotTableRow",
    "PivotTableRowCell",
    "PivotTableRows",
    "PivotTableTable",
    "PivotTableValue",
    "createPivotTableRef",
    "injectCell",
    "injectField",
    "injectFieldFilter",
    "injectGroupToggle",
    "injectHeaderCell",
    "injectOrderControl",
    "injectPivotTable",
    "injectPivotTableRef",
    "injectPivotTableState",
    "injectValue",
    "injectValueControls",
];

/** Every runtime export of `entry` is `source`'s, the same value. */
const mirrors = (entry: object, source: object) => {
    for (const [name, value] of Object.entries(source)) {
        expect((entry as Record<string, unknown>)[name], name).toBe(value);
    }
};

describe("@fragiola/pivot-table-angular", () => {
    it("re-exports the whole core, identical", () => {
        expect(read("src/public-api.ts")).toMatch(
            /^export \* from "@fragiola\/pivot-table";$/m,
        );
        mirrors(angular, core);
    });

    it("exports exactly the documented runtime API besides the core", () => {
        const own = Object.keys(angular).filter((name) => !(name in core));
        expect(own.sort()).toEqual([...OWN].sort());
        // every directive is in PIVOT_TABLE, for a component's imports
        expect(
            [...angular.PIVOT_TABLE].map((each) => each.name).sort(),
        ).toEqual(OWN.filter((name) => name.startsWith("PivotTable")).sort());
    });

    it("mirrors the core's subpaths as secondary entry points, with the adapter's parts on the features'", () => {
        const pkg = JSON.parse(read("package.json")) as { exports: object };
        const corePkg = JSON.parse(read("../core/package.json")) as {
            exports: object;
        };
        // and the `internal` entry the main entry and the features' share
        expect(
            Object.keys(pkg.exports).filter((key) => key !== "./internal"),
        ).toEqual(Object.keys(corePkg.exports));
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
        ).toEqual(["injectVirtualWindow"]);
    });

    it("gives every secondary entry point its ng-package.json", () => {
        for (const entry of [
            "internal",
            "aggregators/stats",
            "derive",
            "export",
            "drag-and-drop",
            "virtualization",
        ]) {
            expect(JSON.parse(read(`${entry}/ng-package.json`))).toMatchObject({
                lib: { entryFile: "public-api.ts" },
            });
        }
    });
});
