// From Query Builder (fragiola/query-builder, site/tests/docs-reference.test.ts), same author and
// licence (itself from Calendar's).
//
// The API reference is written by hand (guidelines docs/site.md: a hand-written `## Props` table per
// part), and this test keeps it honest: it reads the sources with regular expressions and fails
// when the pages drift from them.
//
// - every export of @fragiola/pivot-table-react (index.ts, and its /drag-and-drop and
//   /virtualization entries) is named on an api/*.mdx page; every `PivotTable.<Part>` (and
//   `DropIndicator`, `DragPreview`) has its page, api/<kebab-case>.mdx, whose `## Props` rows are exactly its
//   `<Part>Props` interface's own fields, whose `## State` rows are its state's fields, and which
//   names its `data-pivot-table-part` (`Rows` and `Cols` render no element: props only);
// - every hook has its `## <hook>` section on api/hooks.mdx, and every field of the hooks' state and
//   result interfaces is a row there;
// - every `get` and `is` key, every member of the model, its options, the fields config, the
//   computed lines and cells, the events and the error codes are on api/model.mdx; every key of the
//   engine and of its features, every member of the engine and the features' options and state, on
//   api/engine.mdx; every field of the document's types on api/json-document.mdx;
// - every export of the aggregators (the root's and /aggregators/stats), of /derive and of
//   /export is on its page (api/aggregators.mdx, api/derive.mdx, api/export.mdx), and the React,
//   Vue and Angular packages mirror each subpath;
// - every export of @fragiola/pivot-table-vue (index.ts, and its /drag-and-drop and
//   /virtualization entries) besides the core's, and every part of its PivotTable namespace (the
//   React parts), is on api/vue.mdx, with the map of React's props;
// - every export of @fragiola/pivot-table-angular (src/public-api.ts, and its /drag-and-drop and
//   /virtualization entries) besides the core's is on api/angular.mdx, every directive of
//   `PIVOT_TABLE` (and `*pivotTableDropIndicator`, `*pivotTableDragPreview`) is a row of its directives table, every hook of
//   the React package has its injection function there, with the map of React's props;
// - every example is linked (`/examples/<id>`) or embedded (`<Example id="<id>"`) from a page, and
//   every example's `docs` link is a page.
//
// Interfaces are read the way Calendar's test reads them: fields are the 4-space-indented
// `name?:` lines of an `export interface … {` block, enough for this codebase's formatting (Biome).

import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { exportedNames } from "../../scripts/exported-names.ts";
import { readPages } from "../contract.ts";
import { DOCS_DIR } from "../sources.ts";

const ROOT = join(import.meta.dirname, "../..");
const REACT_SRC = join(ROOT, "packages/react/src");
const VUE_SRC = join(ROOT, "packages/vue/src");
const ANGULAR = join(ROOT, "packages/angular");
const CORE_SRC = join(ROOT, "packages/core/src");
const EXAMPLES = join(ROOT, "examples/react/src/examples");
const META = join(ROOT, "examples/shared/src/meta");

const read = (path: string) => readFileSync(path, "utf-8");
const core = (path: string) => read(join(CORE_SRC, path));
const page = (slug: string) => read(join(DOCS_DIR, "api", `${slug}.mdx`));
const apiPages = () =>
    [...readPages(DOCS_DIR)].filter(([path]) => path.startsWith("api/"));

/** `DropIndicator` → `drop-indicator`. */
const kebab = (name: string) =>
    name.replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase();

/** Every source file of a package, by path. */
function sourcesOf(dir: string): Map<string, string> {
    const files = new Map<string, string>();
    for (const name of readdirSync(dir)) {
        const path = join(dir, name);
        if (statSync(path).isDirectory()) {
            for (const [each, source] of sourcesOf(path)) {
                files.set(each, source);
            }
        } else if (/\.tsx?$/.test(name)) {
            files.set(path, read(path));
        }
    }
    return files;
}

/** The 4-space-indented field names of a declaration's body. */
const fieldsOf = (body: string) =>
    [...body.matchAll(/^ {4}(?:readonly )?"?([\w-]+)"?\??:/gm)].map(
        (field) => field[1] ?? "",
    );

/**
 * The fields of `export interface <name> … { … }` in `source` (undefined when absent), and the
 * state its heritage gives the primitive props (`DivPrimitiveProps<FieldState<T>>` → `FieldState`).
 */
function interfaceFields(
    source: string,
    name: string,
): { fields: string[]; state: string | undefined } | undefined {
    const declared = new RegExp(
        `export interface ${name}\\b([^{]*)\\{(?:\\}|([\\s\\S]*?)\\n\\})`,
    ).exec(source);
    if (!declared) return undefined;
    const state = /PrimitiveProps<(\w+)/.exec(declared[1] ?? "")?.[1];
    return { fields: fieldsOf(declared[2] ?? ""), state };
}

/** The fields of the object literal parts of `export type <name> = … { … };`. */
function typeFields(source: string, name: string): string[] {
    const body =
        new RegExp(`export type ${name}\\b[^=]*=([\\s\\S]*?)\\n\\};`).exec(
            source,
        )?.[1] ?? "";
    return fieldsOf(body);
}

/** The members of an interface of methods (`run<…>(`, `use(`), at 4 spaces. */
function interfaceMethods(source: string, name: string): string[] {
    const body =
        new RegExp(
            `export interface ${name}\\b[^{]*\\{([\\s\\S]*?)\\n\\}`,
        ).exec(source)?.[1] ?? "";
    return [...body.matchAll(/^ {4}(?:readonly )?(\w+)(?:[<(]|: \{)/gm)].map(
        (member) => member[1] ?? "",
    );
}

/** The string members of `export type <name> = "a" | "b";`. */
function unionMembers(source: string, name: string): string[] {
    const body =
        new RegExp(`export type ${name}\\b[^=]*=([^;]*);`).exec(source)?.[1] ??
        "";
    return [...body.matchAll(/"([\w-]+)"/g)].map((member) => member[1] ?? "");
}

/** The first-cell names of every markdown table row: `` | `name(…)` | `` gives `name`. */
function tableRowNames(mdx: string): Set<string> {
    const names = new Set<string>();
    for (const match of mdx.matchAll(/^\| `([^`]+)`/gm)) {
        const cell = match[1] ?? "";
        names.add(cell.split(/[(<\s]/)[0] ?? cell);
    }
    return names;
}

/** The part of a page under `## <heading>`, up to the next `##`. */
function section(mdx: string, heading: string): string | undefined {
    const start = mdx.search(new RegExp(`^## ${heading}$`, "m"));
    if (start < 0) return undefined;
    const rest = mdx.slice(start).replace(/^.*\n/, "");
    const end = rest.search(/^## /m);
    return end < 0 ? rest : rest.slice(0, end);
}

/** `name` appears in the page as code: `` `name` ``, `` `name<…>` ``, `` `name(…)` ``, `` `name.x` ``. */
const mentions = (mdx: string, name: string) =>
    new RegExp(`\`${name.replace(/[$.]/g, "\\$&")}[\`<(. ]`).test(mdx);

/** Every field is a row of the page, or named on it as code. */
function expectOnPage(mdx: string, where: string, names: readonly string[]) {
    const rows = tableRowNames(mdx);
    const missing = names.filter(
        (name) => !rows.has(name) && !mentions(mdx, name),
    );
    expect(missing, `missing on ${where}`).toEqual([]);
}

/** Every field is a row of the page's tables. */
function expectRows(mdx: string, where: string, names: readonly string[]) {
    const rows = tableRowNames(mdx);
    const missing = names.filter((name) => !rows.has(name));
    expect(missing, `rows missing on ${where}`).toEqual([]);
}

const sources = sourcesOf(REACT_SRC);
const index = read(join(REACT_SRC, "index.ts"));
const dragAndDropEntry = read(join(REACT_SRC, "drag-and-drop/index.ts"));
const virtualizationEntry = read(join(REACT_SRC, "virtualization/index.ts"));

/** The parts: `PivotTable.<Part>`, and the drag feature's `DropIndicator` and `DragPreview`. */
const DRAG_PARTS = new Set(["DropIndicator", "DragPreview"]);
const PARTS = [
    ...exportedNames(read(join(REACT_SRC, "parts.ts"))),
    ...DRAG_PARTS,
];
/** The parts that render no element of their own: children functions over the lines. */
const LISTS = new Set(["Rows", "Cols"]);

/** Where a part's component (and its props interface) lives. */
const partFile = (name: string) =>
    DRAG_PARTS.has(name)
        ? join(REACT_SRC, `drag-and-drop/${kebab(name)}.tsx`)
        : join(REACT_SRC, "components", `${kebab(name)}.tsx`);

/** The fields of the interface `name` wherever the React package declares it (`[]` for an empty state). */
function reactState(name: string): string[] | undefined {
    for (const source of sources.values()) {
        const fields = interfaceFields(source, name);
        if (fields) return fields.fields;
        if (
            new RegExp(`export type ${name} = Record<never, never>;`).test(
                source,
            )
        )
            return [];
    }
    return undefined;
}

describe("the React reference", () => {
    it("names every export of the React package on an api page", () => {
        const pages = apiPages();
        const names = [
            ...exportedNames(index),
            ...exportedNames(dragAndDropEntry),
            ...exportedNames(virtualizationEntry),
        ];
        expect(names).toContain("PivotTable");
        expect(names).toContain("useFieldFilter");
        expect(names).toContain("useVirtualWindow");
        const missing = names.filter(
            (name) => !pages.some(([, mdx]) => mentions(mdx, name)),
        );
        expect(missing, "exports named on no api/*.mdx page").toEqual([]);
    });

    it("gives every part its page, its exact ## Props table, its state and its part name", () => {
        expect(PARTS).toEqual([
            "Area",
            "Areas",
            "Body",
            "Cell",
            "Cols",
            "Corner",
            "Field",
            "Head",
            "HeaderCell",
            "Root",
            "Row",
            "Rows",
            "Table",
            "Value",
            "DropIndicator",
            "DragPreview",
        ]);
        for (const name of PARTS) {
            const slug = kebab(name);
            const source = read(partFile(name));
            const props = interfaceFields(source, `${name}Props`);
            expect(props, `${name}Props in ${partFile(name)}`).toBeDefined();
            const mdx = page(slug);
            const table = section(mdx, "Props");
            expect(table, `## Props on api/${slug}.mdx`).toBeDefined();
            expect(
                [...tableRowNames(table ?? "")].sort(),
                `the ## Props rows of api/${slug}.mdx are ${name}Props' own fields`,
            ).toEqual([...(props?.fields ?? [])].sort());
            if (LISTS.has(name)) continue;
            // the element's props and the primitive props, linked from every part but the root
            expect(table, `api/${slug}.mdx names the common props`).toMatch(
                /common props/,
            );
            const state = props?.state ? reactState(props.state) : undefined;
            expect(state, `${name}'s state`).toBeDefined();
            const states = tableRowNames(section(mdx, "State") ?? "");
            for (const field of state ?? []) {
                expect(
                    states.has(field),
                    `api/${slug}.mdx ## State: ${props?.state}.${field}`,
                ).toBe(true);
            }
            expect(mdx, `api/${slug}.mdx names its part`).toContain(
                `data-pivot-table-part="${slug}"`,
            );
        }
    });

    it("lists the primitive props on the root page", () => {
        const fields =
            interfaceFields(
                read(join(REACT_SRC, "utils/use-render.ts")),
                "PrimitiveProps",
            )?.fields ?? [];
        expect(fields).toEqual(["render", "className", "style", "ref"]);
        expectRows(
            section(page("root"), "Common props") ?? "",
            "api/root.mdx ## Common props",
            fields,
        );
    });

    it("gives every hook its section and every field of its state and result a row", () => {
        const mdx = page("hooks");
        const hooks = [
            ...exportedNames(index),
            ...exportedNames(virtualizationEntry),
        ].filter((name) => /^use[A-Z]/.test(name));
        expect(hooks.length).toBe(12);
        for (const hook of hooks) {
            expect(mdx, `## ${hook} on api/hooks.mdx`).toMatch(
                new RegExp(`^## \`?${hook}\`?$`, "m"),
            );
        }
        const hookTypes = exportedNames(index).filter(
            (name) =>
                /State$|Result$|Handle$|Ref$/.test(name) &&
                [...sources].some(
                    ([path, source]) =>
                        path.includes("/hooks/") &&
                        interfaceFields(source, name),
                ),
        );
        expect(hookTypes).toContain("FieldFilterState");
        expect(hookTypes).toContain("UseValueControlsResult");
        for (const name of hookTypes) {
            expectRows(mdx, `api/hooks.mdx (${name})`, reactState(name) ?? []);
        }
    });
});

describe("the Vue reference", () => {
    const vueIndex = read(join(VUE_SRC, "index.ts"));
    const vueDragAndDrop = read(join(VUE_SRC, "drag-and-drop/index.ts"));
    const vueVirtualization = read(join(VUE_SRC, "virtualization/index.ts"));
    const mdx = page("vue");

    it("re-exports the core and exports the PivotTable namespace from parts.ts", () => {
        expect(vueIndex).toMatch(/^export \* from "@fragiola\/pivot-table";$/m);
        expect(vueIndex).toMatch(/export \* as PivotTable from "\.\/parts"/);
        expect(vueDragAndDrop).toMatch(
            /^export \* from "@fragiola\/pivot-table\/drag-and-drop";$/m,
        );
        expect(vueVirtualization).toMatch(
            /^export \* from "@fragiola\/pivot-table\/virtualization";$/m,
        );
    });

    it("names every export of the Vue package, and of its feature entries, on api/vue.mdx", () => {
        const names = [
            ...exportedNames(vueIndex),
            ...exportedNames(vueDragAndDrop),
            ...exportedNames(vueVirtualization),
        ];
        expect(names).toContain("typedPivotTable");
        expect(names).toContain("DropIndicatorSlots");
        expect(names).toContain("useVirtualWindow");
        expect(names.filter((name) => !mentions(mdx, name))).toEqual([]);
        expect(mdx).toContain("@fragiola/pivot-table-vue/drag-and-drop");
        expect(mdx).toContain("@fragiola/pivot-table-vue/virtualization");
    });

    it("lists every part, the React package's, as a row of its components table", () => {
        const vueParts = exportedNames(read(join(VUE_SRC, "parts.ts")));
        expect([...vueParts].sort()).toEqual(
            [...exportedNames(read(join(REACT_SRC, "parts.ts")))].sort(),
        );
        for (const name of vueParts) {
            expect(mdx, `PivotTable.${name}`).toMatch(
                new RegExp(`^\\| \`PivotTable\\.${name}\` \\|`, "m"),
            );
        }
        expect(mdx).toMatch(/^\| `DropIndicator` \|/m);
        expect(mdx).toMatch(/^\| `DragPreview` \|/m);
    });

    it("gives every hook of the React package its composable, on api/vue.mdx", () => {
        const hooks = exportedNames(index).filter((name) =>
            /^(use|create)[A-Z]/.test(name),
        );
        expect(hooks).toContain("useFieldFilter");
        const vueNames = new Set(exportedNames(vueIndex));
        for (const hook of hooks) {
            expect(vueNames.has(hook), `the Vue package's ${hook}`).toBe(true);
            expect(mdx, `api/vue.mdx: ${hook}`).toMatch(
                new RegExp(`^\\| \`${hook}[<(]`, "m"),
            );
        }
    });

    it("maps every common React prop of a part to Vue", () => {
        const table = section(mdx, "How React's props map") ?? "";
        for (const prop of [
            "render",
            "className",
            "ref",
            "onAnnounce",
            "config",
        ]) {
            expect(table, `React's ${prop}`).toMatch(
                new RegExp(`^\\| \`${prop}[\`={ ]`, "m"),
            );
        }
    });
});

describe("the Angular reference", () => {
    const angularIndex = read(join(ANGULAR, "src/public-api.ts"));
    const angularDragAndDrop = read(
        join(ANGULAR, "drag-and-drop/public-api.ts"),
    );
    const angularVirtualization = read(
        join(ANGULAR, "virtualization/public-api.ts"),
    );
    const directives = join(ANGULAR, "src/lib/directives");
    const mdx = page("angular");

    it("re-exports the core and the features' entries", () => {
        expect(angularIndex).toMatch(
            /^export \* from "@fragiola\/pivot-table";$/m,
        );
        expect(angularDragAndDrop).toMatch(
            /^export \* from "@fragiola\/pivot-table\/drag-and-drop";$/m,
        );
        expect(angularVirtualization).toMatch(
            /^export \* from "@fragiola\/pivot-table\/virtualization";$/m,
        );
    });

    it("names every export of the Angular package, and of its feature entries, on api/angular.mdx", () => {
        const names = [
            ...exportedNames(angularIndex),
            ...exportedNames(angularDragAndDrop),
            ...exportedNames(angularVirtualization),
        ];
        expect(names).toContain("PIVOT_TABLE");
        expect(names).toContain("DropIndicatorContext");
        expect(names).toContain("injectVirtualWindow");
        expect(names.filter((name) => !mentions(mdx, name))).toEqual([]);
        expect(mdx).toContain("@fragiola/pivot-table-angular/drag-and-drop");
        expect(mdx).toContain("@fragiola/pivot-table-angular/virtualization");
    });

    it("lists every directive, the React parts and the toggle, as a row of its directives table", () => {
        const selectors = [
            ...readdirSync(directives).map((file) =>
                read(join(directives, file)),
            ),
            read(join(ANGULAR, "drag-and-drop/drop-indicator.directive.ts")),
            read(join(ANGULAR, "drag-and-drop/drag-preview.directive.ts")),
        ].flatMap((source) =>
            [...source.matchAll(/selector: "(ng-template)?\[(\w+)\]"/g)].map(
                ([, template, name]) => ({
                    name: name ?? "",
                    // a structural directive's row is `*name`
                    structural: template !== undefined,
                }),
            ),
        );
        expect(selectors).toHaveLength(19);
        expect(
            selectors
                .filter((one) => one.structural)
                .map((one) => one.name)
                .sort(),
        ).toEqual([
            "pivotTableAreaItem",
            "pivotTableCols",
            "pivotTableDragPreview",
            "pivotTableDropIndicator",
            "pivotTableRowCell",
            "pivotTableRows",
        ]);
        for (const { name, structural } of selectors) {
            const row = structural ? `\\*${name}` : `\\[${name}\\]`;
            expect(mdx, name).toMatch(new RegExp(`^\\| \`${row}\` \\|`, "m"));
        }
    });

    it("gives every hook of the React package its injection function, on api/angular.mdx", () => {
        const hooks = exportedNames(index).filter((name) =>
            /^use[A-Z]/.test(name),
        );
        expect(hooks).toContain("useFieldFilter");
        const angularNames = new Set([
            ...exportedNames(angularIndex),
            ...exportedNames(angularVirtualization),
        ]);
        for (const hook of [
            ...hooks,
            ...exportedNames(virtualizationEntry).filter((name) =>
                /^use[A-Z]/.test(name),
            ),
        ]) {
            const name = hook.replace(/^use/, "inject");
            expect(
                angularNames.has(name),
                `the Angular package's ${name}`,
            ).toBe(true);
            expect(mdx, `api/angular.mdx: ${name}`).toMatch(
                new RegExp(`^\\| \`${name}[<(]`, "m"),
            );
        }
        expect(mdx).toMatch(/^\| `createPivotTableRef[<(]/m);
    });

    it("maps every common React prop of a part to Angular", () => {
        const table = section(mdx, "How React's props map") ?? "";
        for (const prop of [
            "render",
            "className",
            "ref",
            "onAnnounce",
            "config",
        ]) {
            expect(table, `React's ${prop}`).toMatch(
                new RegExp(`^\\| \`${prop}[\`={ ]`, "m"),
            );
        }
        expect(table).toContain("children function");
    });
});

describe("the core reference", () => {
    const queries = core("state/queries.ts");
    const attributes = core("attributes/part-attributes.ts");
    const model = core("model/pivot-table-model.ts");

    it("puts every get and is key, and every member of the model, on api/model.mdx", () => {
        const mdx = page("model");
        const keys = [
            ...(interfaceFields(queries, "GetMap")?.fields ?? []),
            ...(interfaceFields(attributes, "AttributesGetMap")?.fields ?? []),
            ...(interfaceFields(queries, "IsMap")?.fields ?? []),
        ];
        expect(keys).toContain("value-scale-by");
        expect(keys).toContain("cell-attributes-by");
        expect(keys).toContain("group-collapsed");
        expectRows(mdx, "api/model.mdx (get and is keys)", keys);
        const members = interfaceMethods(model, "PivotTableModel");
        expect(members).toEqual([
            "run",
            "can",
            "check",
            "get",
            "is",
            "use",
            "subscribe",
            "dispatch",
        ]);
        expectOnPage(mdx, "api/model.mdx (members)", members);
    });

    it("puts the options, the fields, the lines, the events and the error codes on api/model.mdx", () => {
        const mdx = page("model");
        const fields = core("fields/field-types.ts");
        const compute = core("compute/compute-types.ts");
        const commands = core("commands/command-types.ts");
        const names = [
            ...(interfaceFields(model, "PivotTableOptions")?.fields ?? []),
            ...(interfaceFields(model, "RunOptions")?.fields ?? []),
            ...(interfaceFields(model, "CommandEvent")?.fields ?? []),
            ...(interfaceFields(fields, "FieldConfig")?.fields ?? []),
            ...(interfaceFields(fields, "FieldInfo")?.fields ?? []),
            ...(interfaceFields(fields, "FieldValue")?.fields ?? []),
            ...(interfaceFields(compute, "VisibleLine")?.fields ?? []),
            ...(interfaceFields(compute, "HeaderCell")?.fields ?? []),
            ...(interfaceFields(compute, "Cell")?.fields ?? []),
            ...(interfaceFields(queries, "PivotTableData")?.fields ?? []),
            ...(interfaceFields(queries, "ValueScale")?.fields ?? []),
            ...(interfaceFields(queries, "CommandSchemas")?.fields ?? []),
        ];
        expect(names).toContain("derive");
        expect(names).toContain("included");
        expectOnPage(mdx, "api/model.mdx (fields)", names);
        const codes = unionMembers(commands, "CommandErrorCode");
        expect(codes).toContain("vetoed");
        expectRows(mdx, "api/model.mdx (error codes)", codes);
        expectOnPage(mdx, "api/model.mdx (exports)", [
            "createPivotTableModel",
            "veto",
            "MiddlewareContext",
            "Middleware",
            "naturalCompare",
            ...unionMembers(fields, "Datatype"),
            ...unionMembers(compute, "LineKind"),
        ]);
    });

    it("puts every key of the engine and of its features, and its members, on api/engine.mdx", () => {
        const mdx = page("engine");
        const engineTypes = core("engine/engine-types.ts");
        const engine = core("engine/pivot-table-engine.ts");
        const drag = core("features/drag-and-drop/drag-and-drop.ts");
        const virtual = core("features/virtualization/virtualization.ts");
        const keys = [
            ...(interfaceFields(engineTypes, "EngineRunMap")?.fields ?? []),
            ...typeFields(engineTypes, "EngineGetMap"),
            ...(interfaceFields(drag, "DragAndDropRun")?.fields ?? []),
            ...(interfaceFields(drag, "DragAndDropGet")?.fields ?? []),
            ...(interfaceFields(virtual, "VirtualizationGet")?.fields ?? []),
        ];
        expect(keys).toEqual([
            "focus",
            "active",
            "style-by",
            "grab",
            "drop",
            "cancel-drag",
            "drag",
            "virtual-window",
        ]);
        expectRows(mdx, "api/engine.mdx (keys)", keys);
        const members = interfaceMethods(engine, "PivotTableEngine");
        expect(members).toContain("adapter");
        expectRows(mdx, "api/engine.mdx (members)", [
            ...members,
            "attach",
            "flush",
            "model",
        ]);
        expectOnPage(mdx, "api/engine.mdx (types)", [
            "createPivotTableEngine",
            "dragAndDrop",
            "virtualization",
            "defineFeature",
            ...(interfaceFields(engine, "PivotTableEngineOptions")?.fields ??
                []),
            ...(interfaceFields(engineTypes, "Announcement")?.fields ?? []),
            ...(interfaceFields(engineTypes, "DropPlace")?.fields ?? []),
            ...(interfaceFields(drag, "DragState")?.fields ?? []),
            ...(interfaceFields(drag, "DragAndDropOptions")?.fields ?? []),
            ...(interfaceFields(virtual, "VirtualWindow")?.fields ?? []),
            ...(interfaceFields(virtual, "VirtualizationOptions")?.fields ??
                []),
        ]);
    });

    it("puts every field of the document's types on api/json-document.mdx", () => {
        const mdx = page("json-document");
        const types = core("document/pivot-table-types.ts");
        for (const name of ["PivotTableDocument", "Value", "Totals"]) {
            const fields = interfaceFields(types, name)?.fields ?? [];
            expect(fields.length, name).toBeGreaterThan(0);
            expectRows(mdx, `api/json-document.mdx (${name})`, fields);
        }
        expectOnPage(mdx, "api/json-document.mdx (exports)", [
            ...exportedNames(types),
            "pivotTableSchema",
            "validatePivotTable",
            "ValidateOptions",
            "PivotTableValidationError",
            "PIVOT_TABLE_DOCUMENT_VERSION",
            "Scalar",
        ]);
    });
});

describe("the subpaths", () => {
    /** Every export of a core entry is on its page, and the React package mirrors the subpath. */
    function expectSubpath(subpath: string, entry: string, slug: string) {
        const names = exportedNames(core(entry));
        expect(names.length, subpath).toBeGreaterThan(0);
        expectOnPage(page(slug), `api/${slug}.mdx (${subpath})`, names);
        for (const [name, entry] of [
            ["react", join(REACT_SRC, subpath, "index.ts")],
            ["vue", join(VUE_SRC, subpath, "index.ts")],
            // an ng-packagr secondary entry point: a folder at the package's root
            ["angular", join(ANGULAR, subpath, "public-api.ts")],
        ]) {
            expect(
                read(entry ?? ""),
                `packages/${name}'s ${subpath} re-exports the core's`,
            ).toContain(`export * from "@fragiola/pivot-table/${subpath}"`);
        }
    }

    it("puts every aggregator, the root's and /aggregators/stats', on api/aggregators.mdx", () => {
        const mdx = page("aggregators");
        const spec = core("aggregators/define-aggregator.ts");
        const builtIns = [
            "counts.ts",
            "extremes.ts",
            "sums.ts",
            "built-in-aggregators.ts",
        ].flatMap((file) => exportedNames(core(`aggregators/${file}`)));
        expect(builtIns).toContain("fractionOfColumn");
        expectOnPage(mdx, "api/aggregators.mdx (built-ins)", [
            ...builtIns,
            "defineAggregator",
            "Aggregator",
            "AggregatorContext",
            "AggregatorKind",
            "CellValue",
            "AggregatorInfo",
            ...unionMembers(spec, "AggregatorKind"),
        ]);
        expectRows(mdx, "api/aggregators.mdx (spec)", [
            ...(interfaceFields(spec, "Aggregator")?.fields ?? []),
            ...interfaceMethods(spec, "Aggregator"),
            ...(interfaceFields(spec, "AggregatorContext")?.fields ?? []),
        ]);
        expectSubpath(
            "aggregators/stats",
            "aggregators/stats/index.ts",
            "aggregators",
        );
    });

    it("puts every export of /derive, its parts and options, on api/derive.mdx", () => {
        expectSubpath("derive", "derive/index.ts", "derive");
        const datePart = core("derive/date-part.ts");
        expectOnPage(page("derive"), "api/derive.mdx (parts)", [
            ...unionMembers(datePart, "DatePart"),
            ...(interfaceFields(datePart, "DatePartOptions")?.fields ?? []),
        ]);
    });

    it("puts every export of /export, and its options, on api/export.mdx", () => {
        expectSubpath("export", "export/index.ts", "export");
        expectRows(page("export"), "api/export.mdx (options)", [
            ...(interfaceFields(core("export/table-rows.ts"), "ExportOptions")
                ?.fields ?? []),
            ...(interfaceFields(core("export/to-csv.ts"), "CsvOptions")
                ?.fields ?? []),
        ]);
    });
});

describe("the examples", () => {
    const ids = readdirSync(EXAMPLES).filter(
        (name) =>
            !name.startsWith("_") &&
            statSync(join(EXAMPLES, name)).isDirectory(),
    );
    const pages = readPages(DOCS_DIR);

    it("links or embeds every example from a docs page", () => {
        expect(ids.length).toBe(16);
        const sources = [...pages.values()];
        for (const id of ids) {
            expect(
                sources.some(
                    (mdx) =>
                        mdx.includes(`/examples/${id})`) ||
                        mdx.includes(`/examples/${id}"`) ||
                        mdx.includes(`<Example id="${id}"`),
                ),
                `example ${id} is linked or embedded`,
            ).toBe(true);
        }
    });

    it("gives every example a docs link to a page", () => {
        for (const id of ids) {
            const docs = /docs: "\/docs\/([^"#]+)"/.exec(
                read(join(META, `${id}.ts`)),
            )?.[1];
            expect(docs, `${id}'s docs link`).toBeDefined();
            expect(pages.has(docs ?? ""), `${id}: /docs/${docs}`).toBe(true);
        }
    });
});
