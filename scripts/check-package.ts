// Fails when a package cannot be published as it is. Run by `pnpm check:package`, after the
// packages built. From Query Builder (fragiola/query-builder, scripts/check-package.ts), itself
// from Calendar (fragiola/calendar) and Dockable (fragiola/dockable), same author and licence.
// Each package is packed with pnpm, which applies `publishConfig` as the publish does, then:
//
// - its packed `exports` (from `publishConfig.exports`) are the repo's `exports` without the source
//   condition, and use only the `types`, `import` and `default` conditions, with targets in `dist`
//   that the tarball holds;
// - publint (strict) and attw (`esm-only` profile) pass on the tarball;
// - every package is the core or an adapter of `ADAPTERS` (React, Vue and Angular), and each
//   adapter depends on the core at its exact version and passes its smoke test: a scratch app
//   outside the workspace that installs the adapter's tarball only (the core tarball comes as its
//   dependency), typechecks, builds and loads its dev server (`reactSmoke`: a Vite + React app, its
//   pins the React package's own devDependencies; `vueSmoke`: a Vite + Vue app of single-file
//   components checked by vue-tsc on TypeScript 6, its pins examples/vue's: what a Vue app
//   installs; `angularSmoke`: a zoneless Vite + Angular app (@analogjs/vite-plugin-angular) of
//   standalone components checked by `ngc` with strict templates, its pins examples/angular's:
//   what an Angular app installs).
import { execFileSync, spawn } from "node:child_process";
import {
    mkdirSync,
    mkdtempSync,
    readdirSync,
    readFileSync,
    rmSync,
    writeFileSync,
} from "node:fs";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { SOURCE_CONDITION } from "./source-condition.ts";

const root = join(import.meta.dirname, "..");

/** The only conditions a published `exports` may use: ESM, with its types. */
const PUBLISHED_CONDITIONS = ["types", "import", "default"];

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

function run(command: string, args: string[], cwd = root): void {
    execFileSync(command, args, { cwd, stdio: "inherit" });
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

/** The frameworks an adapter is written for. */
export type Framework = "react" | "vue" | "angular";

/** What `check:package` checks of an adapter, besides what every package gets. */
export interface AdapterCheck {
    /** its directory, `packages/<dir>` */
    dir: string;
    framework: Framework;
    /**
     * Its smoke test, in an empty scratch directory outside the workspace: an app that installs
     * the adapter's tarball only (the core tarball comes as its dependency), typechecks, builds and
     * loads its dev server. Throws on any failure.
     */
    smoke: (
        app: string,
        tarballs: { core: string; adapter: string },
    ) => Promise<void>;
}

/**
 * The version the smoke app installs of `name`: the pin of `dir` (`packages/react`: the adapter's
 * devDependencies, what its tests run on; `examples/vue`: what a Vue app installs, the Vite plugin
 * of single-file components and vue-tsc's TypeScript 6 included; `examples/angular`: what an
 * Angular app installs, the Analog plugin and the Angular compiler's TypeScript 6 included). A pin
 * missing from it fails.
 */
function smokeVersion(dir: string, name: string): string {
    const manifest = JSON.parse(
        readFileSync(join(root, dir, "package.json"), "utf8"),
    ) as {
        dependencies?: Record<string, string>;
        devDependencies?: Record<string, string>;
    };
    const version =
        manifest.devDependencies?.[name] ?? manifest.dependencies?.[name];
    if (version === undefined) {
        throw new Error(`${dir} does not pin ${name}`);
    }
    return version;
}

// Everything from the React package, the core included: a React app installs that one only. A
// pivot table with every primitive and part hook, drag and drop and virtualization from their
// entries, a derived field and an export, typed by the registry.
const REACT_SMOKE_MAIN = `import {
    type BodyRow,
    type CellState,
    createPivotTableModel,
    type GridCell,
    PivotTable,
    useFieldFilter,
    useGroupToggle,
    useOrderControl,
    usePivotTableRef,
    useValueControls,
} from "@fragiola/pivot-table-react";
import { median } from "@fragiola/pivot-table-react/aggregators/stats";
import { bin } from "@fragiola/pivot-table-react/derive";
import { DropIndicator, dragAndDrop } from "@fragiola/pivot-table-react/drag-and-drop";
import { toCsv } from "@fragiola/pivot-table-react/export";
import { useVirtualWindow, virtualization } from "@fragiola/pivot-table-react/virtualization";
import { builtInAggregators } from "@fragiola/pivot-table-react";
import { createRoot } from "react-dom/client";

type Sale = { region: string; year: number; units: number };
type Types = { record: Sale; field: "region" | "year" | "units" | "band" };
const records: Sale[] = [
    { region: "North", year: 2024, units: 3 },
    { region: "South", year: 2025, units: 5 },
];
const features = [dragAndDrop(), virtualization({ rowSize: 24 })] as const;
const model = createPivotTableModel<Types, typeof features>(
    { version: 1, rows: ["region"], cols: ["year"], values: [{ id: "u", aggregator: "sum", fields: ["units"] }] },
    {
        records,
        fields: [{ name: "band", derive: bin("units", 5) }],
        aggregators: [...builtInAggregators, median],
        features,
    },
);

function Filter() {
    const { state, toggle } = useFieldFilter<Types>("region");
    return (
        <ul>
            {state.values.map((each) => (
                <li key={String(each.value)}>
                    <input type="checkbox" aria-label={String(each.value)} checked={each.included} onChange={() => toggle(each.value)} />
                </li>
            ))}
        </ul>
    );
}
function Aggregator() {
    const { state, setAggregator } = useValueControls<Types>("u");
    return (
        <select aria-label="Aggregator" value={state.value?.aggregator} onChange={(event) => setAggregator(event.target.value)}>
            {state.aggregators.map((each) => <option key={each.id}>{each.id}</option>)}
        </select>
    );
}
function Sort() {
    const { state, toggle } = useOrderControl("rows", { valueId: "u" });
    return <button type="button" aria-pressed={state.active} onClick={toggle}>Sort</button>;
}
function Toggle(props: { cell: Extract<GridCell, { part: "header-cell" }> }) {
    const { props: toggle } = useGroupToggle({ axis: props.cell.axis, key: props.cell.header.key });
    return <button type="button" aria-label="Toggle" {...toggle} />;
}
function Window() {
    const window = useVirtualWindow();
    return <output>{window ? window.rows.end - window.rows.start : 0}</output>;
}
const value = (state: CellState) => (state.value === null ? "" : String(state.value));
function cell(each: GridCell) {
    if (each.part === "corner") return <PivotTable.Corner />;
    if (each.part === "header-cell") {
        return (
            <PivotTable.HeaderCell cell={each} className={(state) => (state.total ? "total" : "")}>
                {String(each.header.key.at(-1) ?? "Total")}
                {each.header.kind === "group" && <Toggle cell={each} />}
            </PivotTable.HeaderCell>
        );
    }
    return <PivotTable.Cell cell={each} render={(props, state) => <td {...props} data-kind={state.kind} />}>{value}</PivotTable.Cell>;
}
function App() {
    const table = usePivotTableRef<Types, typeof features>();
    return (
        <PivotTable.Root<Types, typeof features> model={model} pivotTableRef={table} onAnnounce={(each) => console.log(each.kind)}>
            <PivotTable.Areas>
                <PivotTable.Area area="rows">
                    {(name) => <PivotTable.Field field={name}>{name}</PivotTable.Field>}
                </PivotTable.Area>
                <PivotTable.Area area="values">
                    {(id) => <PivotTable.Value valueId={id}>{id}</PivotTable.Value>}
                </PivotTable.Area>
                <DropIndicator area="rows" />
            </PivotTable.Areas>
            <Filter />
            <Aggregator />
            <Sort />
            <Window />
            <PivotTable.Table aria-label="Sales">
                <PivotTable.Head>
                    <PivotTable.Cols>{(rowIndex: number) => <PivotTable.Row rowIndex={rowIndex}>{cell}</PivotTable.Row>}</PivotTable.Cols>
                </PivotTable.Head>
                <PivotTable.Body>
                    <PivotTable.Rows>{(row: BodyRow) => <PivotTable.Row rowIndex={row.rowIndex}>{cell}</PivotTable.Row>}</PivotTable.Rows>
                </PivotTable.Body>
            </PivotTable.Table>
            <button type="button" onClick={() => console.log(toCsv(table.current?.model.get("table") ?? model.get("table")))}>CSV</button>
        </PivotTable.Root>
    );
}
const root = document.getElementById("root");
if (root) createRoot(root).render(<App />);
`;

/**
 * A scratch Vite + React app in \`dir\` that depends on the React tarball only: the core tarball is
 * installed as its dependency, never declared by the app. Its versions are the React package's
 * pins; Vite compiles the JSX itself.
 */
function writeReactSmokeApp(dir: string, core: string, react: string): void {
    const version = (name: string) => smokeVersion("packages/react", name);
    const manifest = {
        name: "pivot-table-smoke",
        private: true,
        type: "module",
        dependencies: {
            "@fragiola/pivot-table-react": `file:${react}`,
            react: version("react"),
            "react-dom": version("react-dom"),
        },
        devDependencies: {
            "@types/react": version("@types/react"),
            "@types/react-dom": version("@types/react-dom"),
            typescript: version("typescript"),
            vite: version("vite"),
        },
    };
    writeFileSync(
        join(dir, "package.json"),
        `${JSON.stringify(manifest, null, 4)}\n`,
    );
    // The React tarball depends on the core at its own version, which the registry does not have:
    // the packed core stands in for it. A file of its own also keeps the app out of any workspace.
    writeFileSync(
        join(dir, "pnpm-workspace.yaml"),
        `overrides:\n  "@fragiola/pivot-table": "file:${core}"\n`,
    );
    writeFileSync(
        join(dir, "index.html"),
        `<!doctype html>\n<html lang="en">\n<body>\n<div id="root"></div>\n<script type="module" src="/src/main.tsx"></script>\n</body>\n</html>\n`,
    );
    // strict, with the published declarations checked too (no skipLibCheck)
    const tsconfig = {
        compilerOptions: {
            target: "ES2022",
            lib: ["ES2022", "DOM", "DOM.Iterable"],
            module: "ESNext",
            moduleResolution: "bundler",
            jsx: "react-jsx",
            strict: true,
            noUncheckedIndexedAccess: true,
            verbatimModuleSyntax: true,
            noEmit: true,
            types: [],
        },
        include: ["src"],
    };
    writeFileSync(
        join(dir, "tsconfig.json"),
        `${JSON.stringify(tsconfig, null, 4)}\n`,
    );
    mkdirSync(join(dir, "src"));
    writeFileSync(join(dir, "src/main.tsx"), REACT_SMOKE_MAIN);
}

function freePort(): Promise<number> {
    return new Promise((resolve, reject) => {
        const server = createServer();
        server.once("error", reject);
        server.listen(0, "127.0.0.1", () => {
            const address = server.address();
            const port =
                typeof address === "object" && address ? address.port : 0;
            server.close(() => resolve(port));
        });
    });
}

async function fetchOk(url: string): Promise<string> {
    const response = await fetch(url);
    const body = await response.text();
    if (!response.ok) {
        throw new Error(`${url}: ${response.status}\n${body.slice(0, 2000)}`);
    }
    return body;
}

/** The absolute imports of a module served by Vite (`/node_modules/.vite/deps/…`, `/@id/…`). */
export function servedImports(code: string): string[] {
    return [...code.matchAll(/(?:from|import)\s*["'](\/[^"']+)["']/g)].flatMap(
        ([, path]) => (path === undefined ? [] : [path]),
    );
}

/** Starts the app's dev server, loads its entry and every module it imports, then stops it. */
async function loadThroughDevServer(
    dir: string,
    entryPath: string,
): Promise<void> {
    const port = await freePort();
    const base = `http://127.0.0.1:${port}`;
    const server = spawn(
        process.execPath,
        [
            join(dir, "node_modules/vite/bin/vite.js"),
            "--host",
            "127.0.0.1",
            "--port",
            String(port),
            "--strictPort",
        ],
        { cwd: dir, stdio: "inherit" },
    );
    const exited = new Promise<void>((resolve) => {
        server.once("exit", () => resolve());
    });
    try {
        const deadline = Date.now() + 30_000;
        for (;;) {
            try {
                await fetchOk(`${base}/`);
                break;
            } catch (error) {
                if (Date.now() > deadline) throw error;
                await new Promise((resolve) => setTimeout(resolve, 250));
            }
        }
        // the entry and the app's own modules it reaches (`/src/app.vue`), each import loaded
        const seen = new Set<string>([entryPath]);
        const queue = [entryPath];
        const imports: string[] = [];
        for (
            let path = queue.shift();
            path !== undefined;
            path = queue.shift()
        ) {
            const code = await fetchOk(`${base}${path}`);
            for (const imported of servedImports(code)) {
                if (seen.has(imported)) continue;
                seen.add(imported);
                imports.push(imported);
                if (imported.startsWith("/src/")) queue.push(imported);
                else await fetchOk(`${base}${imported}`);
            }
        }
        if (!imports.some((path) => path.includes("@fragiola"))) {
            throw new Error(
                `the dev server's entry imports no package (${entryPath}): ${imports.join(", ")}`,
            );
        }
        console.log(
            `check-package: the dev server loads the entry (${imports.length} imports)`,
        );
    } finally {
        // the app's directory is removed next: the server must be gone first
        server.kill();
        await exited;
    }
}

/**
 * The React smoke test: the scratch Vite + React app installs the React tarball, typechecks,
 * builds and loads its dev server.
 */
async function reactSmoke(
    app: string,
    tarballs: { core: string; adapter: string },
): Promise<void> {
    writeReactSmokeApp(app, tarballs.core, tarballs.adapter);
    run("pnpm", ["install", "--no-frozen-lockfile"], app);
    run("pnpm", ["exec", "tsc", "--noEmit"], app);
    run("pnpm", ["exec", "vite", "build"], app);
    await loadThroughDevServer(app, "/src/main.tsx");
}

// Everything from the Vue package, the core included: a Vue app installs that one only. A pivot
// table in single-file components, so that vue-tsc checks the templates against the published
// types: every primitive with its slots (`v-slot="{ item }"`, `{ rowIndex }`, `{ row }`,
// `{ cell }`, a cell's state, `#render`), `v-model:config` and `@announce` on the root typed by
// `typedPivotTable`, the composables typed by the registry, drag and drop and virtualization from
// their entries, a derived field, a statistical aggregator and an export.
const VUE_SMOKE_MAIN = `import { createApp } from "vue";
import App from "./app.vue";

createApp(App).mount("#root");
`;

const VUE_SMOKE_TYPES = `export type Sale = { region: string; year: number; units: number };
export type Types = { record: Sale; field: "region" | "year" | "units" | "band" };
`;

const VUE_SMOKE_TOGGLE = `<script setup lang="ts">
import { type HeaderGridCell, useGroupToggle } from "@fragiola/pivot-table-vue";

const props = defineProps<{ cell: HeaderGridCell }>();
const { state, props: toggle } = useGroupToggle(() => ({ axis: props.cell.axis, key: props.cell.header.key }));
</script>

<template>
    <button type="button" aria-label="Toggle" v-bind="toggle">{{ state.collapsed ? "+" : "-" }}</button>
</template>
`;

const VUE_SMOKE_CELL = `<script setup lang="ts">
import { type CellState, type GridCell, PivotTable } from "@fragiola/pivot-table-vue";
import AppToggle from "./app-toggle.vue";

defineProps<{ cell: GridCell }>();
const format = (state: CellState) => (state.value === null ? "" : String(state.value));
</script>

<template>
    <PivotTable.Corner v-if="cell.part === 'corner'" />
    <PivotTable.HeaderCell v-else-if="cell.part === 'header-cell'" :cell="cell" :class="{ total: cell.header.kind === 'total' }" v-slot="state">
        {{ state.total ? "Total" : String(state.key.at(-1)) }}
        <AppToggle v-if="state.group" :cell="cell" />
    </PivotTable.HeaderCell>
    <PivotTable.Cell v-else :cell="cell">
        <template #render="{ props, state, children }">
            <td v-bind="props" :data-kind="state.kind"><component :is="children" /></td>
        </template>
        <template #default="state">{{ format(state) }}</template>
    </PivotTable.Cell>
</template>
`;

const VUE_SMOKE_ROW = `<script setup lang="ts">
import { PivotTable } from "@fragiola/pivot-table-vue";
import AppCell from "./app-cell.vue";

defineProps<{ rowIndex: number }>();
</script>

<template>
    <PivotTable.Row :row-index="rowIndex" v-slot="{ cell }"><AppCell :cell="cell" /></PivotTable.Row>
</template>
`;

const VUE_SMOKE_CONTROLS = `<script setup lang="ts">
import { useFieldFilter, useOrderControl, useValueControls } from "@fragiola/pivot-table-vue";
import { useVirtualWindow } from "@fragiola/pivot-table-vue/virtualization";
import type { Types } from "./types";

const filter = useFieldFilter<Types>("region");
const controls = useValueControls<Types>("u");
const sort = useOrderControl("rows", { valueId: "u" });
const window = useVirtualWindow();
</script>

<template>
    <ul>
        <li v-for="each in filter.state.value.values" :key="String(each.value)">
            <input type="checkbox" :aria-label="String(each.value)" :checked="each.included" @change="filter.toggle(each.value)" />
        </li>
    </ul>
    <select aria-label="Aggregator" :value="controls.state.value.value?.aggregator"
        @change="controls.setAggregator(($event.target as HTMLSelectElement).value)">
        <option v-for="each in controls.state.value.aggregators" :key="each.id">{{ each.id }}</option>
    </select>
    <button type="button" :aria-pressed="sort.state.value.active" @click="sort.toggle">Sort</button>
    <output>{{ window ? window.rows.end - window.rows.start : 0 }}</output>
</template>
`;

const VUE_SMOKE_APP = `<script setup lang="ts">
import {
    type Announcement,
    builtInAggregators,
    createPivotTableModel,
    PivotTable,
    type PivotTableDocument,
    type PivotTableDocumentJson,
    typedPivotTable,
    usePivotTableRef,
} from "@fragiola/pivot-table-vue";
import { median } from "@fragiola/pivot-table-vue/aggregators/stats";
import { bin } from "@fragiola/pivot-table-vue/derive";
import { DropIndicator, dragAndDrop } from "@fragiola/pivot-table-vue/drag-and-drop";
import { toCsv } from "@fragiola/pivot-table-vue/export";
import { virtualization } from "@fragiola/pivot-table-vue/virtualization";
import { shallowRef } from "vue";
import AppControls from "./app-controls.vue";
import AppRow from "./app-row.vue";
import type { Sale, Types } from "./types";

const records: Sale[] = [
    { region: "North", year: 2024, units: 3 },
    { region: "South", year: 2025, units: 5 },
];
const json: PivotTableDocumentJson<Types> = {
    version: 1,
    rows: ["region"],
    cols: ["year"],
    values: [{ id: "u", aggregator: "sum", fields: ["units"] }],
};
const features = [dragAndDrop(), virtualization({ rowSize: 24 })] as const;
const model = createPivotTableModel<Types, typeof features>(json, {
    records,
    fields: [{ name: "band", derive: bin("units", 5) }],
    aggregators: [...builtInAggregators, median],
    features,
});
const Typed = typedPivotTable<Types, typeof features>();
const table = usePivotTableRef<Types, typeof features>();
const config = shallowRef<PivotTableDocumentJson<Types> | PivotTableDocument<Types>>(json);

function onAnnounce(announcement: Announcement) {
    console.log(announcement.kind);
}
function exportCsv() {
    console.log(toCsv(table.current?.model.get("table") ?? model.get("table")));
}
</script>

<template>
    <Typed.Root :model="model" v-model:config="config" :pivot-table-ref="table" @announce="onAnnounce">
        <PivotTable.Areas as="section">
            <PivotTable.Area area="rows" v-slot="{ item }">
                <PivotTable.Field :field="item">{{ item }}</PivotTable.Field>
            </PivotTable.Area>
            <PivotTable.Area area="values" v-slot="{ item }">
                <PivotTable.Value :value-id="item" v-slot="{ kind }">{{ item }} {{ kind }}</PivotTable.Value>
            </PivotTable.Area>
            <Typed.Field field="band" v-slot="{ area }">band in {{ area }}</Typed.Field>
            <DropIndicator area="rows" />
        </PivotTable.Areas>
        <AppControls />
        <PivotTable.Table aria-label="Sales" class="table" style="width: 100%">
            <PivotTable.Head>
                <PivotTable.Cols v-slot="{ rowIndex }"><AppRow :row-index="rowIndex" /></PivotTable.Cols>
            </PivotTable.Head>
            <PivotTable.Body>
                <PivotTable.Rows v-slot="{ row }"><AppRow :row-index="row.rowIndex" /></PivotTable.Rows>
            </PivotTable.Body>
        </PivotTable.Table>
        <button type="button" @click="exportCsv">CSV</button>
    </Typed.Root>
</template>
`;

const VUE_SMOKE_SHIM = `declare module "*.vue" {
    import type { DefineComponent } from "vue";
    const component: DefineComponent;
    export default component;
}
`;

/**
 * A scratch Vite + Vue app in \`dir\` that depends on the Vue tarball only (the core tarball
 * stands in for its dependency). vue-tsc runs on TypeScript 6 (it does not run on TypeScript 7
 * yet), its versions examples/vue's (\`@vitejs/plugin-vue\` included), with the published
 * declarations checked too (no skipLibCheck).
 */
function writeVueSmokeApp(dir: string, core: string, vue: string): void {
    const version = (name: string) => smokeVersion("examples/vue", name);
    const manifest = {
        name: "pivot-table-smoke-vue",
        private: true,
        type: "module",
        dependencies: {
            "@fragiola/pivot-table-vue": `file:${vue}`,
            vue: version("vue"),
        },
        devDependencies: {
            "@vitejs/plugin-vue": version("@vitejs/plugin-vue"),
            typescript: version("typescript"),
            vite: version("vite"),
            "vue-tsc": version("vue-tsc"),
        },
    };
    writeFileSync(
        join(dir, "package.json"),
        `${JSON.stringify(manifest, null, 4)}\n`,
    );
    writeFileSync(
        join(dir, "pnpm-workspace.yaml"),
        `overrides:\n  "@fragiola/pivot-table": "file:${core}"\n`,
    );
    writeFileSync(
        join(dir, "vite.config.js"),
        `import vue from "@vitejs/plugin-vue";\nimport { defineConfig } from "vite";\n\nexport default defineConfig({ plugins: [vue()] });\n`,
    );
    writeFileSync(
        join(dir, "index.html"),
        `<!doctype html>\n<html lang="en">\n<body>\n<div id="root"></div>\n<script type="module" src="/src/main.ts"></script>\n</body>\n</html>\n`,
    );
    const tsconfig = {
        compilerOptions: {
            target: "ES2022",
            lib: ["ES2022", "DOM", "DOM.Iterable"],
            module: "ESNext",
            moduleResolution: "bundler",
            jsx: "preserve",
            strict: true,
            noUncheckedIndexedAccess: true,
            verbatimModuleSyntax: true,
            noEmit: true,
            types: [],
        },
        include: ["src/**/*.ts", "src/**/*.vue"],
    };
    writeFileSync(
        join(dir, "tsconfig.json"),
        `${JSON.stringify(tsconfig, null, 4)}\n`,
    );
    mkdirSync(join(dir, "src"));
    const files: Record<string, string> = {
        "main.ts": VUE_SMOKE_MAIN,
        "types.ts": VUE_SMOKE_TYPES,
        "shims.d.ts": VUE_SMOKE_SHIM,
        "app.vue": VUE_SMOKE_APP,
        "app-controls.vue": VUE_SMOKE_CONTROLS,
        "app-row.vue": VUE_SMOKE_ROW,
        "app-cell.vue": VUE_SMOKE_CELL,
        "app-toggle.vue": VUE_SMOKE_TOGGLE,
    };
    for (const [name, code] of Object.entries(files)) {
        writeFileSync(join(dir, "src", name), code);
    }
}

/**
 * The Vue smoke test: the scratch Vite + Vue app installs the Vue tarball, typechecks its
 * templates (vue-tsc), builds and loads its dev server.
 */
async function vueSmoke(
    app: string,
    tarballs: { core: string; adapter: string },
): Promise<void> {
    writeVueSmokeApp(app, tarballs.core, tarballs.adapter);
    run("pnpm", ["install", "--no-frozen-lockfile"], app);
    run("pnpm", ["exec", "vue-tsc", "--noEmit"], app);
    run("pnpm", ["exec", "vite", "build"], app);
    await loadThroughDevServer(app, "/src/main.ts");
}

// Everything from the Angular package, the core included: an Angular app installs that one only.
// Standalone OnPush components, bootstrapped zoneless: every directive (`PIVOT_TABLE`) on the app's
// own elements, the typed template contexts (`*pivotTableAreaItem="let item"`, `*pivotTableRows="let
// row"`, `*pivotTableRowCell="let cell"`, `*pivotTableDropIndicator="'rows'; let drop"`), the state
// through `exportAs`, `[(config)]`, `(announce)` and `[pivotTableRef]`, the injection functions
// typed by the registry, drag and drop and virtualization from their entries, a derived field, a
// statistical aggregator and an export. \`ngc\` checks the templates strictly against the published
// declarations.
const ANGULAR_SMOKE_MAIN = `import {
    ChangeDetectionStrategy,
    Component,
    inject,
    provideZonelessChangeDetection,
    signal,
} from "@angular/core";
import { bootstrapApplication } from "@angular/platform-browser";
import {
    type Announcement,
    builtInAggregators,
    createPivotTableModel,
    injectFieldFilter,
    injectOrderControl,
    injectPivotTableRef,
    injectValueControls,
    PIVOT_TABLE,
    PivotTableCell,
    type PivotTableDocument,
    type PivotTableDocumentJson,
    PivotTableRow,
} from "@fragiola/pivot-table-angular";
import { median } from "@fragiola/pivot-table-angular/aggregators/stats";
import { bin } from "@fragiola/pivot-table-angular/derive";
import { DropIndicator, dragAndDrop } from "@fragiola/pivot-table-angular/drag-and-drop";
import { toCsv } from "@fragiola/pivot-table-angular/export";
import { injectVirtualWindow, virtualization } from "@fragiola/pivot-table-angular/virtualization";

type Sale = { region: string; year: number; units: number };
type Types = { record: Sale; field: "region" | "year" | "units" | "band" };

@Component({
    selector: "[appCell]",
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: \`{{ text() }}\`,
})
class Cell {
    private readonly cell = inject(PivotTableCell);
    text(): string {
        const { value } = this.cell.state();
        return value === null ? "" : String(value);
    }
}

@Component({
    selector: "[appRow]",
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [PIVOT_TABLE, Cell],
    host: { "[class.total]": "row.state().total" },
    template: \`<ng-container *pivotTableRowCell="let cell">
        @if (cell.part === "corner") {
            <td pivotTableCorner></td>
        } @else if (cell.part === "header-cell") {
            <th [pivotTableHeaderCell]="cell" #header="pivotTableHeaderCell" [class.total]="header.state().total">
                @if (header.state().group) {
                    <button type="button" aria-label="Toggle" [pivotTableGroupToggle]="header.state()" #toggle="pivotTableGroupToggle">{{ toggle.state().collapsed ? "+" : "-" }}</button>
                }
                {{ header.state().key.at(-1) }}
            </th>
        } @else {
            <td [pivotTableCell]="cell" appCell></td>
        }
    </ng-container>\`,
})
class Row {
    protected readonly row = inject(PivotTableRow);
}

@Component({
    selector: "app-controls",
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: \`
        <ul>
            @for (each of filter.state().values; track each.value) {
                <li><input type="checkbox" [attr.aria-label]="each.value" [checked]="each.included" (change)="filter.toggle(each.value)" /></li>
            }
        </ul>
        <select aria-label="Aggregator" (change)="controls.setAggregator($any($event.target).value)">
            @for (each of controls.state().aggregators; track each.id) {
                <option [value]="each.id" [selected]="each.id === controls.state().value?.aggregator">{{ each.id }}</option>
            }
        </select>
        <button type="button" [attr.aria-pressed]="sort.state().active" (click)="sort.toggle()">Sort</button>
        <output>{{ rendered() }}</output>
    \`,
})
class Controls {
    protected readonly filter = injectFieldFilter<Types>("region");
    protected readonly controls = injectValueControls<Types>("u");
    protected readonly sort = injectOrderControl("rows", { valueId: "u" });
    private readonly window = injectVirtualWindow();
    rendered(): number {
        const window = this.window();
        return window ? window.rows.end - window.rows.start : 0;
    }
}

const records: Sale[] = [
    { region: "North", year: 2024, units: 3 },
    { region: "South", year: 2025, units: 5 },
];
const json: PivotTableDocumentJson<Types> = {
    version: 1,
    rows: ["region"],
    cols: ["year"],
    values: [{ id: "u", aggregator: "sum", fields: ["units"] }],
};
const features = [dragAndDrop(), virtualization({ rowSize: 24 })] as const;

@Component({
    selector: "app-root",
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [PIVOT_TABLE, DropIndicator, Controls, Row],
    template: \`
        <div [pivotTableRoot]="model" [(config)]="config" [pivotTableRef]="table" (announce)="announced($event)" #root="pivotTableRoot" [class.dragging]="root.state().dragging">
            <section pivotTableAreas>
                <div pivotTableArea="rows">
                    <button *pivotTableAreaItem="let item" type="button" [pivotTableField]="item" #field="pivotTableField">{{ item }} {{ field.state().area }}</button>
                    <div *pivotTableDropIndicator="let drop" [style.order]="drop.index"></div>
                </div>
                <div pivotTableArea="values">
                    <div *pivotTableAreaItem="let item" [pivotTableValue]="item" #value="pivotTableValue">{{ item }} {{ value.state().kind }}</div>
                </div>
            </section>
            <app-controls />
            <table pivotTableTable aria-label="Sales" class="table">
                <thead pivotTableHead><tr *pivotTableCols="let rowIndex" [pivotTableRow]="rowIndex" appRow></tr></thead>
                <tbody pivotTableBody><tr *pivotTableRows="let row" [pivotTableRow]="row.rowIndex" appRow></tr></tbody>
            </table>
            <button type="button" (click)="exportCsv()">CSV</button>
        </div>
    \`,
})
class App {
    readonly model = createPivotTableModel<Types, typeof features>(json, {
        records,
        fields: [{ name: "band", derive: bin("units", 5) }],
        aggregators: [...builtInAggregators, median],
        features,
    });
    readonly table = injectPivotTableRef<Types, typeof features>();
    readonly config = signal<PivotTableDocumentJson<Types> | PivotTableDocument<Types>>(json);
    announced(announcement: Announcement): void {
        console.log(announcement.kind);
    }
    exportCsv(): void {
        console.log(toCsv((this.table.current?.model ?? this.model).get("table")));
    }
}

bootstrapApplication(App, {
    providers: [provideZonelessChangeDetection()],
}).catch((error: unknown) => console.error(error));
`;

/**
 * A scratch Vite + Angular app in `dir` (@analogjs/vite-plugin-angular) that depends on the Angular
 * tarball only (the core tarball comes as its dependency), on the Angular tools and TypeScript 6.0
 * (examples/angular's pins: what an Angular app installs).
 */
function writeAngularSmokeApp(
    dir: string,
    core: string,
    angular: string,
): void {
    const version = (name: string) => smokeVersion("examples/angular", name);
    const manifest = {
        name: "pivot-table-smoke-angular",
        private: true,
        type: "module",
        dependencies: {
            "@angular/common": version("@angular/common"),
            "@angular/compiler": version("@angular/compiler"),
            "@angular/core": version("@angular/core"),
            "@angular/platform-browser": version("@angular/platform-browser"),
            "@fragiola/pivot-table-angular": `file:${angular}`,
            rxjs: version("rxjs"),
        },
        devDependencies: {
            "@analogjs/vite-plugin-angular": version(
                "@analogjs/vite-plugin-angular",
            ),
            "@angular/build": version("@angular/build"),
            "@angular/compiler-cli": version("@angular/compiler-cli"),
            typescript: version("typescript"),
            vite: version("vite"),
        },
    };
    writeFileSync(
        join(dir, "package.json"),
        `${JSON.stringify(manifest, null, 4)}\n`,
    );
    // the core tarball for the version the Angular tarball pins; the Analog plugin's TypeScript is
    // the app's (6.0), and @angular/build's native helpers keep their prebuilt binaries
    writeFileSync(
        join(dir, "pnpm-workspace.yaml"),
        [
            "overrides:",
            `  "@fragiola/pivot-table": "file:${core}"`,
            "packageExtensions:",
            '  "@analogjs/vite-plugin-angular":',
            "    peerDependencies:",
            '      typescript: "*"',
            "allowBuilds:",
            "  esbuild: true",
            '  "@parcel/watcher": false',
            "  lmdb: false",
            "  msgpackr-extract: false",
            "",
        ].join("\n"),
    );
    writeFileSync(
        join(dir, "vite.config.js"),
        `import angular from "@analogjs/vite-plugin-angular";\nimport { defineConfig } from "vite";\n\nexport default defineConfig({ plugins: [angular({ tsconfig: "tsconfig.json" })] });\n`,
    );
    writeFileSync(
        join(dir, "index.html"),
        `<!doctype html>\n<html lang="en">\n<body>\n<app-root></app-root>\n<script type="module" src="/src/main.ts"></script>\n</body>\n</html>\n`,
    );
    // strict, strict templates, with the published declarations checked too (no skipLibCheck)
    const tsconfig = {
        compilerOptions: {
            target: "ES2022",
            lib: ["ES2022", "DOM", "DOM.Iterable"],
            module: "ESNext",
            moduleResolution: "bundler",
            strict: true,
            noUncheckedIndexedAccess: true,
            verbatimModuleSyntax: true,
            useDefineForClassFields: false,
            types: [],
        },
        angularCompilerOptions: {
            strictTemplates: true,
            strictInjectionParameters: true,
            strictInputAccessModifiers: true,
        },
        include: ["src"],
    };
    writeFileSync(
        join(dir, "tsconfig.json"),
        `${JSON.stringify(tsconfig, null, 4)}\n`,
    );
    mkdirSync(join(dir, "src"));
    writeFileSync(join(dir, "src/main.ts"), ANGULAR_SMOKE_MAIN);
}

/**
 * The Angular smoke test: the scratch zoneless Vite + Angular app installs the Angular tarball,
 * typechecks (ngc, strict templates), builds and loads its dev server.
 */
async function angularSmoke(
    app: string,
    tarballs: { core: string; adapter: string },
): Promise<void> {
    writeAngularSmokeApp(app, tarballs.core, tarballs.adapter);
    run("pnpm", ["install", "--no-frozen-lockfile"], app);
    run("pnpm", ["exec", "ngc", "-p", "tsconfig.json", "--noEmit"], app);
    run("pnpm", ["exec", "vite", "build"], app);
    await loadThroughDevServer(app, "/src/main.ts");
}

/** Every adapter, one per package under packages/ but the core (`unlistedPackages` checks it). */
export const ADAPTERS: readonly AdapterCheck[] = [
    { dir: "react", framework: "react", smoke: reactSmoke },
    { dir: "vue", framework: "vue", smoke: vueSmoke },
    { dir: "angular", framework: "angular", smoke: angularSmoke },
];

/** The packages/ directories that are neither the core nor an adapter of `adapters`. */
export function unlistedPackages(
    dirs: readonly string[],
    adapters: readonly Pick<AdapterCheck, "dir">[] = ADAPTERS,
): string[] {
    return dirs.filter(
        (dir) =>
            dir !== "core" && !adapters.some((adapter) => adapter.dir === dir),
    );
}

/**
 * Why an adapter's packed manifest does not pin the core at its exact version, or nothing: one
 * core per page, whatever the adapters a page loads.
 */
export function corePinProblem(
    adapter: { name: string; dependencies?: Record<string, string> },
    coreVersion: string,
): string | undefined {
    const pinned = adapter.dependencies?.["@fragiola/pivot-table"];
    return pinned === coreVersion
        ? undefined
        : `${adapter.name} depends on the core at "${pinned}", not at ${coreVersion}`;
}

/** A tarball's `package.json`. */
function packedManifest(tarball: string): {
    name: string;
    version: string;
    dependencies?: Record<string, string>;
} {
    return JSON.parse(
        execFileSync("tar", ["-xOzf", tarball, "package/package.json"], {
            encoding: "utf8",
        }),
    );
}

async function main(): Promise<void> {
    const packs = mkdtempSync(join(tmpdir(), "pivot-table-pack-"));
    const apps: string[] = [];
    try {
        const names = readdirSync(join(root, "packages"));
        const unlisted = unlistedPackages(names);
        if (unlisted.length > 0) {
            throw new Error(
                `packages/${unlisted.join(", packages/")}: not the core and not in ADAPTERS (scripts/check-package.ts)`,
            );
        }
        const tarballs = new Map(
            names.map((name) => [name, pack(name, packs)]),
        );
        const problems = [...tarballs].flatMap(([name, tarball]) =>
            lint(name, tarball),
        );
        if (problems.length > 0) {
            throw new Error(
                `The packed exports are wrong:\n${problems.join("\n")}`,
            );
        }
        const core = tarballs.get("core");
        if (core === undefined) throw new Error("packages/core is expected");
        const coreVersion = packedManifest(core).version;
        for (const adapter of ADAPTERS) {
            const tarball = tarballs.get(adapter.dir);
            if (tarball === undefined) {
                throw new Error(`packages/${adapter.dir} is expected`);
            }
            const problem = corePinProblem(
                packedManifest(tarball),
                coreVersion,
            );
            if (problem) throw new Error(problem);
            const app = mkdtempSync(
                join(tmpdir(), `pivot-table-smoke-${adapter.dir}-`),
            );
            apps.push(app);
            await adapter.smoke(app, { core, adapter: tarball });
            console.log(`check-package: ${adapter.dir}: the smoke app passes`);
        }
        console.log("check-package: every package can be published");
    } finally {
        for (const dir of [packs, ...apps]) {
            rmSync(dir, { recursive: true, force: true, maxRetries: 5 });
        }
    }
}

// only when run, not when a test imports it
if (import.meta.main) {
    await main();
}
