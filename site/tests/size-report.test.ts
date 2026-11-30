// From Query Builder (fragiola/query-builder, site/tests/size-report.test.ts), same author and
// licence. The size report (scripts/size-report.ts), a report and never a gate: it lists every
// public entry, measures an entry with every chunk it imports (an entry with `over` only what the
// other entry does not already bring), and reports an entry not built instead of failing.
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import {
    closureOf,
    ENTRIES,
    loadMinify,
    measure,
} from "../../scripts/size-report.ts";

const dir = mkdtempSync(join(tmpdir(), "pivot-table-size-"));
afterAll(() => rmSync(dir, { recursive: true, force: true }));

/** Writes built files under `<dir>/packages/core/dist`. */
function dist(files: Record<string, string>): void {
    const path = join(dir, "packages", "core", "dist");
    mkdirSync(path, { recursive: true });
    for (const [name, code] of Object.entries(files)) {
        writeFileSync(join(path, name), code);
    }
}

/** Code that does not compress away: `count` distinct exported constants. */
function code(prefix: string, count: number): string {
    return Array.from(
        { length: count },
        (_, index) =>
            `export const ${prefix}${index} = ${(index * 7919) % 104729} * Math.random() + "${prefix}${(index * 31) % 997}";`,
    ).join("\n");
}

describe("the size report", () => {
    it("lists every public entry, once", () => {
        const names = ENTRIES.map((entry) => entry.name);
        expect(new Set(names).size).toBe(names.length);
        expect(names).toEqual([
            "core root",
            "core /derive",
            "core /export",
            "core /aggregators/stats",
            "core /drag-and-drop",
            "core /virtualization",
            "react root",
            "react /drag-and-drop",
            "react /virtualization",
            "vue root",
            "vue /drag-and-drop",
            "vue /virtualization",
            "angular root",
            "angular /drag-and-drop",
            "angular /virtualization",
        ]);
        expect(
            ENTRIES.find((entry) => entry.name === "core /aggregators/stats")
                ?.entry,
        ).toBe("packages/core/dist/aggregators-stats.js");
        expect(
            ENTRIES.find((entry) => entry.name === "core /drag-and-drop")?.over,
        ).toBe("packages/core/dist/index.js");
        expect(
            ENTRIES.find((entry) => entry.name === "react /virtualization")
                ?.over,
        ).toBe("packages/react/dist/index.js");
        expect(
            ENTRIES.find((entry) => entry.name === "angular /drag-and-drop"),
        ).toEqual({
            name: "angular /drag-and-drop",
            entry: "packages/angular/dist/fesm2022/fragiola-pivot-table-angular-drag-and-drop.mjs",
            over: "packages/angular/dist/fesm2022/fragiola-pivot-table-angular.mjs",
        });
    });

    it("measures a large entry and an entry not built, and fails on neither", async () => {
        const minify = await loadMinify();
        dist({ "big.js": code("big", 400) });
        expect(
            measure(
                { name: "big", entry: "packages/core/dist/big.js" },
                minify,
                dir,
            ),
        ).toBeGreaterThan(1024);
        expect(
            measure(
                { name: "later", entry: "packages/core/dist/later.js" },
                minify,
                dir,
            ),
        ).toBeUndefined();
    });

    it("counts the chunks an entry imports, and not those of `over`", async () => {
        const minify = await loadMinify();
        dist({
            "root.js": `import "./shared.js";\n${code("root", 20)}`,
            "shared.js": code("shared", 300),
            "feature.js": `import "./shared.js";\nimport "./own.js";\n${code("feature", 5)}`,
            "own.js": code("own", 5),
        });
        expect(
            closureOf(join(dir, "packages/core/dist/feature.js")).map((file) =>
                file.slice(dir.length + "/packages/core/dist/".length),
            ),
        ).toEqual(["feature.js", "shared.js", "own.js"]);
        const alone = measure(
            {
                name: "feature",
                entry: "packages/core/dist/feature.js",
            },
            minify,
            dir,
        );
        const over = measure(
            {
                name: "feature",
                entry: "packages/core/dist/feature.js",
                over: "packages/core/dist/root.js",
            },
            minify,
            dir,
        );
        expect(over).toBeLessThan((alone ?? 0) / 3);
    });

    it("counts the sibling entries an ng-packagr bundle imports by the package's name, not the core", () => {
        const fesm = join(dir, "packages/angular/dist/fesm2022");
        mkdirSync(fesm, { recursive: true });
        writeFileSync(
            join(fesm, "fragiola-x-angular.mjs"),
            `import { a } from "@fragiola/x-angular/internal";\nimport { b } from "@fragiola/x";\nimport "./chunk.mjs";\n${code("root", 5)}`,
        );
        writeFileSync(
            join(fesm, "fragiola-x-angular-internal.mjs"),
            code("internal", 5),
        );
        writeFileSync(join(fesm, "chunk.mjs"), code("chunk", 5));
        expect(
            closureOf(join(fesm, "fragiola-x-angular.mjs")).map((file) =>
                file.slice(fesm.length + 1),
            ),
        ).toEqual([
            "fragiola-x-angular.mjs",
            "chunk.mjs",
            "fragiola-x-angular-internal.mjs",
        ]);
    });
});
