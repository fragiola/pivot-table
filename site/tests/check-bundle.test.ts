// From Query Builder (fragiola/query-builder, site/tests/check-bundle.test.ts), same author and
// licence. The bundle guard (scripts/check-bundle.ts) against planted builds: an entry whose source
// maps name another subpath's folder, through a chunk too, fails; its own folders and shared core
// code pass.
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import {
    ADAPTER_SUBPATHS,
    ANGULAR_SUBPATHS,
    bundleProblems,
    PACKAGES,
    SUBPATHS,
} from "../../scripts/check-bundle.ts";

const dirs: string[] = [];
afterAll(() => {
    for (const dir of dirs) rmSync(dir, { recursive: true, force: true });
});

/**
 * A package whose `dist` holds each file with a source map naming `sources` (from the package),
 * importing its `imports` (a chunk beside it, or a bare name).
 */
function built(
    files: Record<string, { imports?: string[]; sources: string[] }>,
) {
    const dir = mkdtempSync(join(tmpdir(), "pivot-table-bundle-"));
    dirs.push(dir);
    mkdirSync(join(dir, "dist", "fesm2022"), { recursive: true });
    for (const [name, { imports = [], sources }] of Object.entries(files)) {
        const up = name.includes("/") ? "../../" : "../";
        writeFileSync(
            join(dir, "dist", name),
            `${imports.map((each) => `import "${each.startsWith("@") ? each : `./${each}`}";`).join("\n")}\nexport {};\n`,
        );
        writeFileSync(
            join(dir, "dist", `${name}.map`),
            JSON.stringify({
                version: 3,
                sources: sources.map((s) => `${up}${s}`),
            }),
        );
    }
    return dir;
}

describe("the bundle guard", () => {
    it("guards both features, /derive, /export and /aggregators/stats", () => {
        expect(SUBPATHS.map((subpath) => subpath.entry)).toEqual([
            "drag-and-drop.js",
            "virtualization.js",
            "derive.js",
            "export.js",
            "aggregators-stats.js",
        ]);
    });

    it("guards the core and the adapters, their features' parts and re-exports", () => {
        expect(PACKAGES.map((pkg) => pkg.dir)).toEqual([
            "core",
            "react",
            "vue",
            "angular",
        ]);
        expect(ADAPTER_SUBPATHS.map((subpath) => subpath.folders[0])).toEqual([
            "src/drag-and-drop/",
            "src/virtualization/",
            "src/derive/",
            "src/export/",
            "src/aggregators/stats/",
        ]);
        const dir = built({
            "index.js": {
                imports: ["indicator.js"],
                sources: ["src/index.ts", "src/components/root.tsx"],
            },
            "indicator.js": {
                sources: ["src/drag-and-drop/drop-indicator.tsx"],
            },
        });
        expect(bundleProblems(dir, ADAPTER_SUBPATHS)).toEqual([
            "index.js carries src/drag-and-drop/drop-indicator.tsx",
        ]);
    });

    it("passes a root and subpaths that carry only their own code", () => {
        const dir = built({
            "index.js": {
                imports: ["model.js"],
                sources: ["src/index.ts", "src/aggregators/sum.ts"],
            },
            "model.js": { sources: ["src/model/pivot-table-model.ts"] },
            "drag-and-drop.js": {
                imports: ["model.js"],
                sources: ["src/features/drag-and-drop/index.ts"],
            },
            "aggregators-stats.js": {
                sources: ["src/aggregators/stats/median.ts"],
            },
        });
        expect(bundleProblems(dir)).toEqual([]);
    });

    it("fails a root that carries a feature, /derive or /export, through a chunk too", () => {
        const dir = built({
            "index.js": {
                imports: ["chunk.js"],
                sources: ["src/index.ts", "src/derive/bin.ts"],
            },
            "chunk.js": {
                sources: [
                    "src/features/virtualization/window.ts",
                    "src/export/to-csv.ts",
                    "src/aggregators/stats/quantile.ts",
                ],
            },
        });
        expect(bundleProblems(dir)).toEqual([
            "index.js carries src/derive/bin.ts",
            "index.js carries src/features/virtualization/window.ts",
            "index.js carries src/export/to-csv.ts",
            "index.js carries src/aggregators/stats/quantile.ts",
        ]);
    });

    it("fails a subpath that carries another one, and a root that is not built", () => {
        const dir = built({
            "index.js": { sources: ["src/index.ts"] },
            "export.js": {
                sources: ["src/export/to-tsv.ts", "src/derive/date-part.ts"],
            },
        });
        expect(bundleProblems(dir)).toEqual([
            "export.js carries src/derive/date-part.ts",
        ]);
        expect(bundleProblems(built({}))).toEqual(["index.js is not built"]);
    });

    it("guards Angular's ng-packagr bundles: their folders, and the subpaths they import by name", () => {
        expect(ANGULAR_SUBPATHS.map((subpath) => subpath.entry)).toEqual([
            "fesm2022/fragiola-pivot-table-angular-drag-and-drop.mjs",
            "fesm2022/fragiola-pivot-table-angular-virtualization.mjs",
            "fesm2022/fragiola-pivot-table-angular-derive.mjs",
            "fesm2022/fragiola-pivot-table-angular-export.mjs",
            "fesm2022/fragiola-pivot-table-angular-aggregators-stats.mjs",
        ]);
        const root = "fesm2022/fragiola-pivot-table-angular.mjs";
        const internal = "fesm2022/fragiola-pivot-table-angular-internal.mjs";
        const good = built({
            [root]: {
                imports: [
                    "@fragiola/pivot-table",
                    "@fragiola/pivot-table-angular/internal",
                ],
                sources: ["src/lib/directives/root.directive.ts"],
            },
            [internal]: { sources: ["internal/utils/part.ts"] },
            "fesm2022/fragiola-pivot-table-angular-drag-and-drop.mjs": {
                imports: [
                    "@fragiola/pivot-table/drag-and-drop",
                    "@fragiola/pivot-table-angular/internal",
                ],
                sources: ["drag-and-drop/drop-indicator.directive.ts"],
            },
        });
        expect(bundleProblems(good, ANGULAR_SUBPATHS, root)).toEqual([]);
        const bad = built({
            [root]: {
                imports: [
                    "@fragiola/pivot-table/virtualization",
                    "@fragiola/pivot-table-angular/internal",
                ],
                sources: ["src/lib/directives/root.directive.ts"],
            },
            // the shared entry carries a feature's part: the root pays for it
            [internal]: {
                sources: [
                    "internal/utils/part.ts",
                    "drag-and-drop/drop-indicator.directive.ts",
                ],
            },
        });
        expect(bundleProblems(bad, ANGULAR_SUBPATHS, root)).toEqual([
            `${root} carries drag-and-drop/drop-indicator.directive.ts`,
            `${root} imports @fragiola/pivot-table/virtualization`,
        ]);
    });
});
