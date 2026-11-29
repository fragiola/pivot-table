// Fails when a package cannot be published as it is. Run by `pnpm check:package`, after the
// packages built. From Query Builder (fragiola/query-builder, scripts/check-package.ts, its
// core-only version), itself from Calendar (fragiola/calendar) and Dockable (fragiola/dockable),
// same author and licence, without the adapters' smoke apps until the adapters' Epics add them.
// Each package is packed with pnpm, which applies `publishConfig` as the publish does, then:
//
// - its packed `exports` (from `publishConfig.exports`) are the repo's `exports` without the source
//   condition, and use only the `types`, `import` and `default` conditions, with targets in `dist`
//   that the tarball holds;
// - publint (strict) and attw (`esm-only` profile) pass on the tarball;
// - every package is the core or an adapter of `ADAPTERS` (none yet: each adapter's Epic adds its
//   exact core pin check and its smoke app).
import { execFileSync } from "node:child_process";
import { mkdtempSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { SOURCE_CONDITION } from "./source-condition.ts";

const root = join(import.meta.dirname, "..");

/** The only conditions a published `exports` may use: ESM, with its types. */
const PUBLISHED_CONDITIONS = ["types", "import", "default"];

/** The adapters' directories under packages/ (each adapter's Epic adds its own, with a smoke app). */
export const ADAPTERS: readonly string[] = [];

/**
 * What is wrong with published `exports`: a condition other than `types`, `import` and `default`,
 * or a target outside `dist` or missing from the tarball (`files`, when given).
 */
export function exportProblems(
    exports: unknown,
    files?: ReadonlySet<string>,
    path = "exports",
): string[] {
    if (typeof exports === "string") {
        if (exports === "./package.json") return [];
        if (!exports.startsWith("./dist/")) {
            return [`${path}: "${exports}" is not in dist`];
        }
        return files && !files.has(exports)
            ? [`${path}: "${exports}" is not in the tarball`]
            : [];
    }
    if (exports === null || typeof exports !== "object") {
        return [`${path}: not a string or an object`];
    }
    return Object.entries(exports).flatMap(([key, value]) => [
        ...(key.startsWith(".") || PUBLISHED_CONDITIONS.includes(key)
            ? []
            : [`${path}: the "${key}" condition is published`]),
        ...exportProblems(value, files, `${path}["${key}"]`),
    ]);
}

/** `exports` without the source condition, at any depth (key order kept: it is the priority). */
export function withoutSource(exports: unknown): unknown {
    if (exports === null || typeof exports !== "object") return exports;
    return Object.fromEntries(
        Object.entries(exports)
            .filter(([key]) => key !== SOURCE_CONDITION)
            .map(([key, value]) => [key, withoutSource(value)]),
    );
}

/** Whether the published `exports` are the repo's `exports` without the source condition. */
export function publishedExportsProblems(
    exports: unknown,
    published: unknown,
): string[] {
    const expected = JSON.stringify(withoutSource(exports));
    const actual = JSON.stringify(published);
    return expected === actual
        ? []
        : [`published exports ${actual} are not the exports ${expected}`];
}

/** The packages/ directories that are neither the core nor an adapter of `adapters`. */
export function unlistedPackages(
    dirs: readonly string[],
    adapters: readonly string[] = ADAPTERS,
): string[] {
    return dirs.filter((dir) => dir !== "core" && !adapters.includes(dir));
}

function run(command: string, args: string[]): void {
    execFileSync(command, args, { cwd: root, stdio: "inherit" });
}

/** `pnpm pack` of `packages/<name>` into `dir`; returns the tarball's path. */
function pack(name: string, dir: string): string {
    const output = execFileSync(
        "pnpm",
        ["pack", "--pack-destination", dir, "--json"],
        { cwd: join(root, "packages", name), encoding: "utf8" },
    );
    return (JSON.parse(output) as { filename: string }).filename;
}

function lint(name: string, tarball: string): string[] {
    const manifest = JSON.parse(
        execFileSync("tar", ["-xOzf", tarball, "package/package.json"], {
            encoding: "utf8",
        }),
    ) as { name: string; exports?: unknown };
    const repo = JSON.parse(
        readFileSync(join(root, "packages", name, "package.json"), "utf8"),
    ) as { exports?: unknown };
    const files = new Set(
        execFileSync("tar", ["-tzf", tarball], { encoding: "utf8" })
            .split("\n")
            .filter((line) => line.startsWith("package/"))
            .map((line) => `./${line.slice("package/".length)}`),
    );
    run("pnpm", ["exec", "publint", tarball, "--strict"]);
    run("pnpm", ["exec", "attw", tarball, "--profile", "esm-only"]);
    return [
        ...exportProblems(manifest.exports, files),
        ...publishedExportsProblems(repo.exports, manifest.exports),
    ].map((problem) => `${manifest.name}: ${problem}`);
}

function main(): void {
    const packs = mkdtempSync(join(tmpdir(), "pivot-table-pack-"));
    try {
        const names = readdirSync(join(root, "packages"));
        const unlisted = unlistedPackages(names);
        if (unlisted.length > 0) {
            throw new Error(
                `packages/${unlisted.join(", packages/")}: not the core and not in ADAPTERS (scripts/check-package.ts)`,
            );
        }
        const problems = names.flatMap((name) => lint(name, pack(name, packs)));
        if (problems.length > 0) {
            throw new Error(
                `The packed exports are wrong:\n${problems.join("\n")}`,
            );
        }
        console.log("check-package: every package can be published");
    } finally {
        rmSync(packs, { recursive: true, force: true, maxRetries: 5 });
    }
}

// only when run, not when a test imports it
if (import.meta.main) {
    main();
}
