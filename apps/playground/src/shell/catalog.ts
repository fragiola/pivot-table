// From Query Builder (fragiola/query-builder, apps/playground/src/shell/catalog.ts), same author and licence.
// Everything the playground can show, read where it lives; components load only when shown.
//
//   examples   examples/react/src/examples/<slug>/index.tsx, with its metadata in
//              examples/shared/src/meta/<slug>.ts: the site's gallery; there is no second list
//   scenarios  src/scenarios/<id>.tsx, found by path: dev-only, never shipped; a file (with a
//              `title` export) is all it takes to add one
import { CATEGORIES, type ExampleMeta } from "examples-shared/meta-types";
import type { ComponentType } from "react";

/** One thing the shell can render. */
export interface Entry {
    readonly kind: "example" | "scenario";
    readonly id: string;
    readonly title: string;
    readonly description?: string;
    readonly load: () => Promise<{ default: ComponentType }>;
}

const exampleModules = import.meta.glob<{ default: ComponentType }>(
    "../../../../examples/react/src/examples/*/index.tsx",
);
const exampleMetas = import.meta.glob<{ default: ExampleMeta }>(
    "../../../../examples/shared/src/meta/*.ts",
    { eager: true },
);
const scenarioModules = import.meta.glob<{
    default: ComponentType;
    title: string;
}>("../scenarios/*.tsx");
const scenarioTitles = import.meta.glob<string>("../scenarios/*.tsx", {
    eager: true,
    import: "title",
});

/** `…/<slug>/index.tsx` or `…/<slug>.ts(x)` → `<slug>`. */
export function slugOf(key: string): string {
    return (
        /\/([^/]+)\/index\.tsx$/.exec(key)?.[1] ??
        /\/([^/]+)\.tsx?$/.exec(key)?.[1] ??
        key
    );
}

/** The examples, in the gallery's order (category, then order). */
export const EXAMPLES: readonly Entry[] = Object.entries(exampleModules)
    .map(([key, load]) => {
        const id = slugOf(key);
        const meta = Object.entries(exampleMetas).find(
            ([metaKey]) => slugOf(metaKey) === id,
        )?.[1].default;
        return { id, meta, load };
    })
    .sort(
        (a, b) =>
            CATEGORIES.indexOf(a.meta?.category ?? "data") -
                CATEGORIES.indexOf(b.meta?.category ?? "data") ||
            (a.meta?.order ?? 0) - (b.meta?.order ?? 0),
    )
    .map(({ id, meta, load }) => ({
        kind: "example",
        id,
        title: meta?.title ?? id,
        description: meta?.description,
        load,
    }));

/** The dev-only scenarios, by file name. */
export const SCENARIOS: readonly Entry[] = Object.entries(scenarioModules)
    .map(([key, load]) => ({
        kind: "scenario" as const,
        id: slugOf(key),
        title: scenarioTitles[key] ?? slugOf(key),
        load,
    }))
    .sort((a, b) => a.id.localeCompare(b.id));
