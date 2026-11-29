// Writes site/docs/api/commands.mdx from the command catalogue, so the reference cannot drift from
// the code: each command's description, its payload and result fields (from its JSON Schemas), an
// example run from code and as JSON. With `--check`, fails instead when the committed page
// differs. From Query Builder (fragiola/query-builder, packages/core/scripts/generate-command-docs.ts),
// itself shaped like Calendar's, same author and licence.
//
// It reads the built package (`dist/index.js`). Every example runs on a sample pivot table: one the
// bus refuses fails the script, so the page never shows a payload that does not work.
//
//   node packages/core/scripts/generate-command-docs.ts [--check]
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { pathToFileURL } from "node:url";

interface JsonSchema {
    readonly type?: string;
    readonly properties?: Record<string, JsonSchema>;
    readonly required?: readonly string[];
    readonly additionalProperties?: boolean | JsonSchema;
    readonly enum?: readonly unknown[];
    readonly items?: JsonSchema;
    readonly anyOf?: readonly JsonSchema[];
}

/** A command as `model.get("commands")` lists it. */
export interface CommandInfo {
    readonly name: string;
    readonly description: string;
    readonly payloadSchema: JsonSchema;
    readonly resultSchema: JsonSchema;
}

interface Model {
    get(key: "commands"): readonly CommandInfo[];
    dispatch(input: unknown): {
        readonly ok: boolean;
        readonly error?: { code: string; message: string; path?: string };
    };
}

const ROOT = join(import.meta.dirname, "../../..");
const OUT = join(ROOT, "site/docs/api/commands.mdx");
const DIST = join(import.meta.dirname, "../dist");

/** The sections of the page, and the commands in each (a prefix ends with a dot). */
const GROUPS: readonly [title: string, prefixes: readonly string[]][] = [
    ["Fields", ["field."]],
    ["Values", ["value.", "values."]],
    ["Filters", ["filter."]],
    ["Order, totals and layout", ["order.", "totals.", "layout."]],
    ["Expand and collapse", ["group.", "groups."]],
    ["Records and the whole document", ["records.", "document."]],
    ["Batches", ["batch"]],
];

/** The sample pivot table every example runs on: a bakery's week. */
const SAMPLE = {
    version: 1,
    rows: ["shop", "bread"],
    cols: ["day"],
    values: [{ id: "loaves", aggregator: "sum", fields: ["loaves"] }],
};

const RECORDS = [
    { shop: "Harbour", bread: "rye", day: "Mon", loaves: 12, price: 4 },
    { shop: "Harbour", bread: "sourdough", day: "Mon", loaves: 20, price: 5 },
    { shop: "Harbour", bread: "rye", day: "Tue", loaves: 9, price: 4 },
    { shop: "Market", bread: "sourdough", day: "Tue", loaves: 31, price: 5 },
    { shop: "Market", bread: "spelt", day: "Mon", loaves: 7, price: 6 },
];

/** Every command's example payload (run on the sample). */
const EXAMPLES: Record<string, unknown> = {
    "field.move": { field: "day", to: { area: "rows", index: 0 } },
    "value.add": { aggregator: "average", fields: ["price"] },
    "value.remove": { valueId: "loaves" },
    "value.set-aggregator": { valueId: "loaves", aggregator: "max" },
    "value.set-fields": { valueId: "loaves", fields: ["price"] },
    "value.move": { valueId: "loaves", index: 0 },
    "values.set-axis": { axis: "rows" },
    "filter.set": { field: "bread", exclude: ["spelt"] },
    "filter.toggle-value": { field: "day", value: "Tue" },
    "filter.only": { field: "shop", value: "Market" },
    "filter.clear": {},
    "order.set": {
        axis: "rows",
        order: { by: "value", valueId: "loaves", direction: "desc" },
    },
    "group.toggle": { axis: "rows", key: ["Harbour"] },
    "group.set-collapsed": { axis: "rows", key: ["Market"], collapsed: true },
    "groups.collapse-all": { axis: "rows", level: 0 },
    "groups.expand-all": { axis: "rows" },
    "totals.set": { subtotals: false },
    "layout.set": { rowLayout: "tabular" },
    "records.set": {
        records: [
            ["shop", "bread", "day", "loaves"],
            ["Harbour", "rye", "Wed", 14],
        ],
    },
    "document.set": {
        document: {
            version: 1,
            rows: ["bread"],
            cols: ["shop"],
            values: [{ id: "loaves", aggregator: "sum", fields: ["loaves"] }],
        },
    },
    batch: {
        commands: [
            {
                command: "value.add",
                payload: { aggregator: "count", fields: [], id: "bakes" },
            },
            {
                command: "order.set",
                payload: {
                    axis: "cols",
                    order: { by: "value", valueId: "bakes", direction: "desc" },
                },
            },
        ],
    },
};

/** A short type for a schema: `string`, `integer`, `"rows" \| "cols"`, `string[]`, … */
function typeOf(schema: JsonSchema): string {
    if (schema.enum)
        return schema.enum.map((value) => JSON.stringify(value)).join(" | ");
    if (schema.anyOf) {
        return [...new Set(schema.anyOf.map(typeOf))].join(" | ");
    }
    if (schema.type === "array")
        return `${schema.items ? typeOf(schema.items) : "JSON"}[]`;
    return schema.type ?? "JSON";
}

/** A Markdown table cell: pipes escaped, one line. */
const cell = (text: string) =>
    text.replaceAll("|", "\\|").replace(/\s+/g, " ").trim();

/** A schema's fields as table rows (an `anyOf` of objects: each branch's, marked by branch). */
function fieldRows(schema: JsonSchema, note = ""): string[] {
    if (schema.anyOf) {
        return schema.anyOf.flatMap((branch, i) =>
            fieldRows(branch, ` (form ${i + 1})`),
        );
    }
    const required = new Set(schema.required ?? []);
    return Object.entries(schema.properties ?? {}).map(
        ([name, field]) =>
            `| \`${name}\` | \`${cell(typeOf(field))}\` | ${required.has(name) ? "yes" : "no"}${note} |`,
    );
}

function fieldTable(schema: JsonSchema): string {
    const rows = fieldRows(schema);
    if (rows.length === 0) return "No fields.";
    return ["| field | type | required |", "| --- | --- | --- |", ...rows].join(
        "\n",
    );
}

function section(command: CommandInfo): string[] {
    const example = EXAMPLES[command.name];
    return [
        `### \`${command.name}\``,
        "",
        command.description,
        "",
        "**Payload**",
        "",
        fieldTable(command.payloadSchema),
        "",
        "**Result**",
        "",
        fieldTable(command.resultSchema),
        "",
        "```ts",
        `model.run("${command.name}", ${JSON.stringify(example)});`,
        `model.dispatch(${JSON.stringify({ command: command.name, payload: example })});`,
        "```",
        "",
    ];
}

/** Whether a command belongs to a section's prefixes. */
const inGroup = (name: string, prefixes: readonly string[]) =>
    prefixes.some((prefix) =>
        prefix.endsWith(".") ? name.startsWith(prefix) : name === prefix,
    );

/** The page for a catalogue: the commands by section. */
export function renderPage(commands: readonly CommandInfo[]): string {
    const listed = new Set<string>();
    const body = GROUPS.flatMap(([title, prefixes]) => {
        const members = commands.filter((command) =>
            inGroup(command.name, prefixes),
        );
        for (const command of members) listed.add(command.name);
        return members.length === 0
            ? []
            : [`## ${title}`, "", ...members.flatMap(section)];
    });
    const unlisted = commands.filter((command) => !listed.has(command.name));
    if (unlisted.length > 0) {
        throw new Error(
            `no section lists ${unlisted.map((command) => command.name).join(", ")}`,
        );
    }
    return [
        "---",
        "title: Commands",
        "description: Every command of the pivot table model, generated from its catalogue.",
        "---",
        "",
        "{/* Generated by packages/core/scripts/generate-command-docs.ts: do not edit by hand. */}",
        "",
        "Every change to a pivot table is a command: `model.run(name, payload)` from code, or",
        "`model.dispatch({ command, payload })` for untrusted JSON. A command never throws on bad",
        "input: it returns `{ ok: true, value }` or `{ ok: false, error: { code, message, path } }`",
        "with the codes `not_found`, `refused`, `vetoed`, `invalid_payload` and `middleware_error`.",
        '`model.get("commands")` lists the same commands with these descriptions and their JSON',
        "Schemas: ready to become an assistant's tools.",
        "",
        ...body,
    ].join("\n");
}

async function expectedPage(): Promise<string> {
    const core = (await import(pathToFileURL(join(DIST, "index.js")).href)) as {
        createPivotTableModel(json: unknown, options: unknown): Model;
    };
    const make = () => core.createPivotTableModel(SAMPLE, { records: RECORDS });
    const commands = make().get("commands");
    for (const command of commands) {
        if (!(command.name in EXAMPLES))
            throw new Error(`no example for "${command.name}"`);
        if (!command.description)
            throw new Error(`no description for "${command.name}"`);
        const result = make().dispatch({
            command: command.name,
            payload: EXAMPLES[command.name],
        });
        if (!result.ok) {
            throw new Error(
                `the example of "${command.name}" fails: ${result.error?.code} ${result.error?.path ?? ""} ${result.error?.message}`,
            );
        }
    }
    return renderPage(commands);
}

async function main(check: boolean): Promise<void> {
    const expected = await expectedPage();
    const actual = existsSync(OUT) ? readFileSync(OUT, "utf8") : undefined;
    if (check) {
        if (expected !== actual) {
            console.error(
                "site/docs/api/commands.mdx is out of date: run `pnpm --filter @fragiola/pivot-table generate:commands`",
            );
            process.exit(1);
        }
        console.log("check:commands: site/docs/api/commands.mdx is current");
        return;
    }
    mkdirSync(dirname(OUT), { recursive: true });
    writeFileSync(OUT, expected);
    console.log("generate-command-docs: wrote site/docs/api/commands.mdx");
}

// only when run, not when a test imports it
if (import.meta.main) {
    await main(process.argv.includes("--check"));
}
