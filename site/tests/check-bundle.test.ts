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
    bundleProblems,
    PACKAGES,
    SUBPATHS,
} from "../../scripts/check-bundle.ts";

const dirs: string[] = [];
afterAll(() => {
    for (const dir of dirs) rmSync(dir, { recursive: true, force: true });
});

/** A package whose `dist` holds each file with a source map naming `sources` (from `src/`). */
function built(
    files: Record<string, { imports?: string[]; sources: string[] }>,
) {
    const dir = mkdtempSync(join(tmpdir(), "pivot-table-bundle-"));
    dirs.push(dir);
    mkdirSync(join(dir, "dist"));
    for (const [name, { imports = [], sources }] of Object.entries(files)) {
        writeFileSync(
            join(dir, "dist", name),
            `${imports.map((chunk) => `import "./${chunk}";`).join("\n")}\nexport {};\n`,
        );
        writeFileSync(
            join(dir, "dist", `${name}.map`),
            JSON.stringify({
                version: 3,
                sources: sources.map((s) => `../${s}`),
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
});
