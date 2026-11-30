// From Query Builder (fragiola/query-builder, site/tests/e2e-suites.test.ts), itself from Calendar
// (fragiola/calendar), same author and licence.
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import {
    changedPaths,
    e2eSuites,
    examplesFrameworks,
    needOf,
} from "../../scripts/e2e-suites.ts";

// the examples apps the pivot table will have (from the React, Vue and Angular Epics)
const EXAMPLES = ["angular", "react", "vue"];
const ALL = { playground: true, examples: EXAMPLES };
const NONE = { playground: false, examples: [] };

// CI's `changes` job runs scripts/e2e-suites.ts against the pull request's base.
describe("the E2E suites a change runs", () => {
    it("runs none for docs only", () => {
        expect(
            e2eSuites(
                [
                    "site/docs/guides/recurrence.mdx",
                    "AGENTS.md",
                    "README.md",
                    "docs/survey.md",
                    "packages/core/README.md",
                ],
                EXAMPLES,
            ),
        ).toEqual(NONE);
    });

    it("runs the playground and React's examples for React", () => {
        expect(
            e2eSuites(
                [
                    "packages/react/src/components/header-cell.tsx",
                    "examples/react/src/examples/basic/index.tsx",
                ],
                EXAMPLES,
            ),
        ).toEqual({ playground: true, examples: ["react"] });
    });

    it("runs only an adapter's examples for Vue or Angular", () => {
        expect(e2eSuites(["packages/vue/src/index.ts"], EXAMPLES)).toEqual({
            playground: false,
            examples: ["vue"],
        });
        expect(
            e2eSuites(
                [
                    "packages/vue/src/index.ts",
                    "examples/angular/src/examples/basic/index.ts",
                ],
                EXAMPLES,
            ),
        ).toEqual({ playground: false, examples: ["angular", "vue"] });
    });

    it("runs every suite for an unknown path, or anything else that is not known to be safe", () => {
        for (const path of [
            "packages/core/src/time-zone/offset.ts",
            "examples/shared/e2e/basic.spec.ts",
            "apps/playground/src/app.tsx",
            "pnpm-lock.yaml",
            "package.json",
            "biome.json",
            ".github/workflows/ci.yml",
            "scripts/e2e-suites.ts",
            "site/export.ts",
            "packages/svelte/src/index.ts",
            "some/new/folder/file.txt",
        ]) {
            expect(needOf(path), path).toBe("all");
            expect(
                e2eSuites(["packages/vue/src/index.ts", path], EXAMPLES),
                path,
            ).toEqual(ALL);
        }
    });

    it("runs none for no change", () => {
        expect(e2eSuites([], EXAMPLES)).toEqual(NONE);
    });

    it("finds the examples apps with a Playwright config, and none in a missing folder", () => {
        // examples/angular, examples/react and examples/vue (the adapters' Epics); examples/shared has
        // no config: every app runs its specs
        expect(examplesFrameworks()).toEqual(["angular", "react", "vue"]);
        // a change confined to Vue runs only examples vue, among the apps there are
        expect(
            e2eSuites(
                [
                    "packages/vue/src/components/cell.ts",
                    "examples/vue/src/examples/basic/index.vue",
                    "examples/vue/src/components/ui/dialog.ts",
                ],
                ["angular", "react", "vue"],
            ),
        ).toEqual({ playground: false, examples: ["vue"] });
        // and one confined to Angular (its package, its examples app) only examples angular
        expect(
            e2eSuites(
                [
                    "packages/angular/src/lib/directives/cell.directive.ts",
                    "packages/angular/drag-and-drop/public-api.ts",
                    "examples/angular/src/examples/basic/index.ts",
                    "examples/angular/src/components/ui/popover.ts",
                ],
                ["angular", "react", "vue"],
            ),
        ).toEqual({ playground: false, examples: ["angular"] });
        expect(examplesFrameworks(join(tmpdir(), "no-such-examples"))).toEqual(
            [],
        );
    });
});

describe("the changed paths of a diff", () => {
    let repo: string | undefined;
    afterEach(() => {
        if (repo) rmSync(repo, { recursive: true, force: true });
        repo = undefined;
    });

    const git = (cwd: string, ...args: string[]) =>
        execFileSync(
            "git",
            [
                "-c",
                "user.name=test",
                "-c",
                "user.email=test@example.com",
                "-c",
                "commit.gpgsign=false",
                ...args,
            ],
            { cwd, encoding: "utf8" },
        );

    it("lists a renamed file under both its paths (`--no-renames`)", () => {
        const dir = mkdtempSync(join(tmpdir(), "pivot-table-e2e-suites-"));
        repo = dir;
        git(dir, "init", "--quiet");
        mkdirSync(join(dir, "packages/core/src/layout"), { recursive: true });
        writeFileSync(
            join(dir, "packages/core/src/layout/header-cell.ts"),
            "export const lanes = 1;\n".repeat(20),
        );
        git(dir, "add", ".");
        git(dir, "commit", "--quiet", "-m", "first");
        mkdirSync(join(dir, "packages/react/src/utils"), { recursive: true });
        git(
            dir,
            "mv",
            "packages/core/src/layout/header-cell.ts",
            "packages/react/src/utils/header-cell.ts",
        );
        git(dir, "commit", "--quiet", "-m", "move");

        const paths = changedPaths("HEAD^1", dir);
        expect(paths.sort()).toEqual([
            "packages/core/src/layout/header-cell.ts",
            "packages/react/src/utils/header-cell.ts",
        ]);
        // the old path is the core's: the move runs every suite, not React's only
        expect(e2eSuites(paths, EXAMPLES)).toEqual(ALL);
    });
});
