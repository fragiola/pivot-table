// From Query Builder (fragiola/query-builder, scripts/size-report.ts), itself from Calendar
// (fragiola/calendar) and Data Grid (fragiola/data-grid), same author and licence. A report, never
// a gate (guidelines architecture/size-and-performance.md#tooling): the size of every built file of
// `packages/*/dist`, and of each public entry as an app importing it pays, the entry and every
// chunk it imports (transitively), each minified with rolldown's minifier (the one tsdown builds
// with), joined, then gzipped. An entry with `over` counts only what `over` does not already bring
// (a feature, always imported with the root). It exits 0 whatever the sizes. Run after `pnpm
// build`; CI writes the report to the job summary.
import { appendFileSync, existsSync, readdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, relative } from "node:path";
import { gzipSync } from "node:zlib";
import { builtFiles, chunksOf, siblingEntriesOf } from "./built-files.ts";

const root = join(import.meta.dirname, "..");

/** One public entry the report measures. */
export interface Entry {
    /** what the report calls it (`core root`, `core /derive`) */
    readonly name: string;
    /** the built entry, from the repository root (`packages/core/dist/index.js`) */
    readonly entry: string;
    /** an entry always imported beside it: its files are not counted again */
    readonly over?: string;
}

const core = "packages/core/dist";
const angular = "packages/angular/dist/fesm2022/fragiola-pivot-table-angular";

/**
 * The public entries, each measured with what it imports: the core's (Epic #5) and the adapters'
 * (React's from Epic #9, Vue's from Epic #12, Angular's from Epic #15, its ng-packagr bundles with
 * the `internal` entry they import); each adapter's Epic adds its own. A feature counts over the
 * root, which an app always imports with it.
 */
export const ENTRIES: readonly Entry[] = [
    { name: "core root", entry: `${core}/index.js` },
    ...["derive", "export", "aggregators/stats"].map((subpath) => ({
        name: `core /${subpath}`,
        entry: `${core}/${subpath.replace("/", "-")}.js`,
    })),
    ...["drag-and-drop", "virtualization"].map((feature) => ({
        name: `core /${feature}`,
        entry: `${core}/${feature}.js`,
        over: `${core}/index.js`,
    })),
    // each adapter: its root, and its features' entries over it (the re-exports of /derive,
    // /export and /aggregators/stats are the core's, measured above)
    ...["react", "vue"].flatMap((adapter) => {
        const dist = `packages/${adapter}/dist`;
        return [
            { name: `${adapter} root`, entry: `${dist}/index.js` },
            ...["drag-and-drop", "virtualization"].map((feature) => ({
                name: `${adapter} /${feature}`,
                entry: `${dist}/${feature}.js`,
                over: `${dist}/index.js`,
            })),
        ];
    }),
    { name: "angular root", entry: `${angular}.mjs` },
    ...["drag-and-drop", "virtualization"].map((feature) => ({
        name: `angular /${feature}`,
        entry: `${angular}-${feature}.mjs`,
        over: `${angular}.mjs`,
    })),
];

type Minify = (filename: string, code: string) => string;

/** rolldown's minifier, through the tsdown the core builds with. */
export async function loadMinify(): Promise<Minify> {
    const fromPackage = createRequire(
        join(root, "packages", "core", "package.json"),
    );
    const fromTsdown = createRequire(fromPackage.resolve("tsdown"));
    const { minifySync } = (await import(
        fromTsdown.resolve("rolldown/experimental")
    )) as {
        minifySync: (filename: string, code: string) => { code: string };
    };
    return (filename, code) => minifySync(filename, code).code;
}

/**
 * An entry and every chunk it imports, transitively, as absolute paths (the entry first): an
 * ng-packagr bundle's sibling entries (`siblingEntriesOf`) count as its chunks.
 */
export function closureOf(entry: string): string[] {
    const seen: string[] = [];
    const visit = (file: string) => {
        if (seen.includes(file) || !existsSync(file)) return;
        seen.push(file);
        const source = readFileSync(file, "utf8");
        for (const chunk of [
            ...chunksOf(source),
            ...(file.endsWith(".mjs") ? siblingEntriesOf(source) : []),
        ]) {
            visit(join(dirname(file), chunk));
        }
    };
    visit(entry);
    return seen;
}

/** The min + gzip bytes of files, minified one by one and gzipped together. */
export function minGzipBytes(files: readonly string[], minify: Minify): number {
    const code = files
        .map((file) => minify(file, readFileSync(file, "utf8")))
        .join("\n");
    return gzipSync(code).length;
}

/** The min + gzip bytes of an entry built under `base` (the repository root), or `undefined` when it is not built. */
export function measure(
    { entry, over }: Entry,
    minify: Minify,
    base: string = root,
): number | undefined {
    const file = join(base, entry);
    if (!existsSync(file)) return undefined;
    const shared = new Set(over ? closureOf(join(base, over)) : []);
    return minGzipBytes(
        closureOf(file).filter((path) => !shared.has(path)),
        minify,
    );
}

const kb = (bytes: number) => `${(bytes / 1024).toFixed(2)} KB`;

function fileTable(minify: Minify): string[] {
    const lines = [
        "| file | raw | gzip | min + gzip | imports |",
        "| --- | --- | --- | --- | --- |",
    ];
    for (const pkg of readdirSync(join(root, "packages"))) {
        const dist = join(root, "packages", pkg, "dist");
        if (!existsSync(dist)) {
            lines.push(`| packages/${pkg} | not built | | | |`);
            continue;
        }
        for (const name of builtFiles(dist)) {
            const file = join(dist, name);
            const source = readFileSync(file, "utf8");
            lines.push(
                `| ${pkg}/${name} | ${kb(Buffer.byteLength(source))} | ${kb(gzipSync(source).length)} | ${kb(minGzipBytes([file], minify))} | ${chunksOf(source).join(", ")} |`,
            );
        }
    }
    return lines;
}

function entryTable(minify: Minify): string[] {
    return [
        "| entry | file | min + gzip |",
        "| --- | --- | --- |",
        ...ENTRIES.map((entry) => {
            const bytes = measure(entry, minify);
            return `| ${entry.name} | ${entry.entry}${entry.over ? ` (over ${relative("packages", entry.over)})` : ""} | ${bytes === undefined ? "not built" : `${bytes} B (${kb(bytes)})`} |`;
        }),
    ];
}

async function main() {
    const minify = await loadMinify();
    const report = [
        "### Entry sizes",
        "",
        ...entryTable(minify),
        "",
        "### Bundle sizes",
        "",
        ...fileTable(minify),
        "",
        "min + gzip: rolldown's minifier, then gzip; an entry counts with the chunks it imports. A report, not a gate.",
        "",
    ].join("\n");
    process.stdout.write(report);
    const summary = process.env.GITHUB_STEP_SUMMARY;
    if (summary) appendFileSync(summary, report);
}

// only when run, not when a test imports it
if (import.meta.main) {
    await main();
}
