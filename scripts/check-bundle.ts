// From Query Builder (fragiola/query-builder, scripts/check-bundle.ts), same author and licence.
// The bundle guard (guidelines architecture/size-and-performance.md, "pay for what you use"): an
// app that imports one entry carries no code of another subpath. For every built entry of the core
// (`packages/core/dist/<entry>.js`), the sources its source maps name, through every chunk it
// imports, must stay out of every other subpath's folders: the root carries no feature
// (`/drag-and-drop`, `/virtualization`), no `/derive`, `/export` or `/aggregators/stats` code; a
// subpath carries no other subpath's. Source maps, as Tree's guard reads them (its core names
// every feature's keys, so string markers would match). Run by `pnpm build`, after the packages
// built; `site/tests/check-bundle.test.ts` plants imports. The adapters' entries are guarded the
// same way (`ADAPTER_SUBPATHS`): an adapter's root carries none of its features' parts.
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { closureOf } from "./size-report.ts";

const root = join(import.meta.dirname, "..");

/** A subpath entry of the core: its built file and the source folders that are its own. */
export interface Subpath {
    /** the built entry, relative to `dist` (`derive.js`) */
    readonly entry: string;
    /** its source folders, relative to the package (`src/derive/`) */
    readonly folders: readonly string[];
}

/**
 * The core's subpath entries, planned by Epic #5 (D10, D11, D5): an entry not built yet is
 * skipped, so each one is guarded from the Issue that builds it.
 */
export const SUBPATHS: readonly Subpath[] = [
    { entry: "drag-and-drop.js", folders: ["src/features/drag-and-drop/"] },
    { entry: "virtualization.js", folders: ["src/features/virtualization/"] },
    { entry: "derive.js", folders: ["src/derive/"] },
    { entry: "export.js", folders: ["src/export/"] },
    { entry: "aggregators-stats.js", folders: ["src/aggregators/stats/"] },
];

/**
 * An adapter's subpath entries (React's from Epic #9, Vue's from Epic #12): its features' parts
 * (`/drag-and-drop`, `/virtualization`) and its re-exports of the core's pure subpaths. Its root
 * reads a feature's keys by name, never its code.
 */
export const ADAPTER_SUBPATHS: readonly Subpath[] = [
    { entry: "drag-and-drop.js", folders: ["src/drag-and-drop/"] },
    { entry: "virtualization.js", folders: ["src/virtualization/"] },
    { entry: "derive.js", folders: ["src/derive/"] },
    { entry: "export.js", folders: ["src/export/"] },
    { entry: "aggregators-stats.js", folders: ["src/aggregators/stats/"] },
];

/** The packages guarded, by directory, with their subpaths. */
export const PACKAGES: readonly {
    readonly dir: string;
    readonly subpaths: readonly Subpath[];
}[] = [
    { dir: "core", subpaths: SUBPATHS },
    { dir: "react", subpaths: ADAPTER_SUBPATHS },
    { dir: "vue", subpaths: ADAPTER_SUBPATHS },
];

/** The root entry: its folders are none, so every subpath's are forbidden. */
const ROOT: Subpath = { entry: "index.js", folders: [] };

/** The sources a built file's source map names, relative to the package (`src/model/x.ts`). */
export function sourcesOf(file: string, packageDir: string): string[] {
    const map = `${file}.map`;
    if (!existsSync(map)) return [];
    const { sources = [] } = JSON.parse(readFileSync(map, "utf8")) as {
        sources?: string[];
    };
    return sources.map((source) =>
        relative(packageDir, join(dirname(file), source)).replaceAll("\\", "/"),
    );
}

/** What is wrong with one entry: each source of another subpath's folders it carries. */
export function entryProblems(
    subpath: Subpath,
    subpaths: readonly Subpath[],
    packageDir: string,
): string[] {
    const dist = join(packageDir, "dist");
    const entry = join(dist, subpath.entry);
    if (!existsSync(entry)) return [];
    const forbidden = subpaths
        .flatMap((other) => other.folders)
        .filter((folder) => !subpath.folders.includes(folder));
    const sources = new Set(
        closureOf(entry).flatMap((file) => sourcesOf(file, packageDir)),
    );
    return [...sources]
        .filter((source) =>
            forbidden.some((folder) => source.startsWith(folder)),
        )
        .map((source) => `${subpath.entry} carries ${source}`);
}

/** Every problem of a package's built entries: the root's and each subpath's. */
export function bundleProblems(
    packageDir: string,
    subpaths: readonly Subpath[] = SUBPATHS,
): string[] {
    if (!existsSync(join(packageDir, "dist", ROOT.entry))) {
        return [`${ROOT.entry} is not built`];
    }
    return [ROOT, ...subpaths].flatMap((subpath) =>
        entryProblems(subpath, subpaths, packageDir),
    );
}

function main(): void {
    const problems = PACKAGES.flatMap(({ dir, subpaths }) =>
        bundleProblems(join(root, "packages", dir), subpaths).map(
            (problem) => `packages/${dir}: ${problem}`,
        ),
    );
    if (problems.length > 0) {
        console.error(
            `The bundle guard failed: an entry carries another subpath's code:\n${problems.join("\n")}`,
        );
        process.exit(1);
    }
    console.log(
        "check-bundle: the root and every subpath carry only their own code",
    );
}

// only when run, not when a test imports it
if (import.meta.main) {
    main();
}
