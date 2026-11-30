// The package check's rules (scripts/check-package.ts), each against a planted sample. From
// Query Builder (fragiola/query-builder, site/tests/check-package.test.ts), itself from Calendar
// (fragiola/calendar), same author and licence.
import { describe, expect, it } from "vitest";
import {
    ADAPTERS,
    corePinProblem,
    exportProblems,
    publishedExportsProblems,
    unlistedPackages,
} from "../../scripts/check-package.ts";

describe("the package check", () => {
    it("lists the React, Vue and Angular adapters, and fails a package that is neither the core nor listed", () => {
        expect(ADAPTERS.map(({ dir, framework }) => [dir, framework])).toEqual([
            ["react", "react"],
            ["vue", "vue"],
            ["angular", "angular"],
        ]);
        expect(unlistedPackages(["core", "react", "vue", "angular"])).toEqual(
            [],
        );
        expect(unlistedPackages(["core", "react", "svelte"])).toEqual([
            "svelte",
        ]);
        expect(
            unlistedPackages(["core", "svelte"], [{ dir: "svelte" }]),
        ).toEqual([]);
    });

    it("wants an adapter to depend on the core at its exact version", () => {
        const adapter = (pin: string) => ({
            name: "@fragiola/pivot-table-react",
            dependencies: { "@fragiola/pivot-table": pin },
        });
        expect(corePinProblem(adapter("0.1.0"), "0.1.0")).toBeUndefined();
        expect(corePinProblem(adapter("^0.1.0"), "0.1.0")).toMatch(
            /not at 0.1.0/,
        );
    });

    it("refuses a published source condition, a target outside dist or one the tarball lacks", () => {
        expect(
            exportProblems({
                ".": {
                    "@fragiola/source": "./src/index.ts",
                    types: "./dist/index.d.ts",
                },
            }),
        ).toEqual([
            'exports["."]: the "@fragiola/source" condition is published',
            'exports["."]["@fragiola/source"]: "./src/index.ts" is not in dist',
        ]);
        expect(
            exportProblems(
                { "./export": { import: "./dist/export.js" } },
                new Set(["./dist/index.js"]),
            ),
        ).toEqual([
            'exports["./export"]["import"]: "./dist/export.js" is not in the tarball',
        ]);
        expect(exportProblems({ "./package.json": "./package.json" })).toEqual(
            [],
        );
    });

    it("wants the published exports to be the repo's without the source condition", () => {
        const exports = {
            ".": {
                "@fragiola/source": "./src/index.ts",
                types: "./dist/index.d.ts",
                default: "./dist/index.js",
            },
        };
        expect(
            publishedExportsProblems(exports, {
                ".": { types: "./dist/index.d.ts", default: "./dist/index.js" },
            }),
        ).toEqual([]);
        expect(
            publishedExportsProblems(exports, {
                ".": { default: "./dist/index.js" },
            }),
        ).toHaveLength(1);
    });
});
