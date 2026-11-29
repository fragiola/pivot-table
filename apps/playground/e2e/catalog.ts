// From Query Builder (fragiola/query-builder, apps/playground/e2e/catalog.ts), same author and licence.
// What the shell lists, read from the files (the shell's catalog reads them through Vite's globs).
import { readdirSync } from "node:fs";
import { join } from "node:path";
import {
    examplesApp,
    listExampleSlugs,
} from "examples-shared/scripts/examples-lib";

export const EXAMPLES = listExampleSlugs(examplesApp("react")).map((id) => ({
    id,
    kind: "example" as const,
}));

export const SCENARIOS = readdirSync(
    join(import.meta.dirname, "../src/scenarios"),
)
    .filter((name) => name.endsWith(".tsx"))
    .map((name) => ({ id: name.slice(0, -4), kind: "scenario" as const }));
