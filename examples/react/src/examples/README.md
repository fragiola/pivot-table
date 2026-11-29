# Examples

Each folder is one example of the site's gallery (`fragiola.com/query-builder/examples/<folder>`),
rendered alone by this app at `index.html?id=<folder>`.

```
src/examples/
  <slug>/index.tsx     the example (default export, "use client")
  <slug>/styles.ts     how it looks: one class string (or state function) per part
  <slug>/*.ts(x)       optional sibling files, shown in the code panel
  _kit/                shared demo content and app logic (the demo's fields and their labels, its
                       queries, the announcements in words, the undo history, persistence, the
                       focus after an add from an empty state); no query builder assembly, no
                       styles
```

What every framework's examples share, and no reader copies, lives once in `examples/shared`
(`examples-shared`, private), so a Vue or Angular app of the same examples reuses it:

```
examples/shared/
  src/meta/<slug>.ts   each example's metadata: title, description, category, order, features,
                       docs link, layout, height (one file per example, for every framework)
  src/meta-types.ts    its shape, the categories and the default heights
  src/themes/          the five themes (one CSS file each, values only) and their list
  src/embed/messages.ts  the embed's messages to the site (`fragiola:example:*`)
  scripts/             the examples finder, the manifest builder, the loader generator
  e2e/                 every Playwright spec (smoke with axe, themes, iframe, keyboard,
                       examples/<slug>.spec.ts), run against each framework's embed
                       (`examplesE2eConfig`)
  tests/               the metadata, themes, contrast and e2e-helper checks
```

An example of this app is a folder `src/examples/<slug>/` with an `index.tsx`, and its metadata is
found by its slug. A folder without metadata, or metadata that no framework app has a folder for,
fails `examples/shared/tests/meta.test.ts`.

## Categories

The gallery groups examples by what they show (`CATEGORIES` in `examples/shared/src/meta-types.ts`,
in sidebar order; the site export contract calls a category a `level`).

| category | what belongs in it |
|---|---|
| `basics` | how a query is assembled and what it holds: rules, nested groups, the datatypes, multi-value operators, comparing fields |
| `interaction` | what a person does and what the query allows: validation, locking and muting, the level limit, the keyboard, drag and drop |
| `data` | the query as data: the formats it is exported to and parsed from, persistence, undo and redo |

## Adding an example

1. Create `src/examples/<slug>/index.tsx` and `styles.ts`, and its metadata in
   `examples/shared/src/meta/<slug>.ts` (see `meta-types.ts`).
2. `pnpm dev` at the root lists it in the playground (`apps/playground`), with hot reload and the
   five themes: `http://localhost:5173/?example=<slug>`. The embed alone is
   `pnpm --filter examples-react dev` (`http://localhost:5198/?id=<slug>`, it regenerates the
   loaders).
3. The smoke e2e visits it in every theme (with axe) and inside an iframe. Add a spec for its main
   behaviour in `examples/shared/e2e/examples/<slug>.spec.ts`: it reaches the example only through
   `data-query-builder-part`, `data-node-id`, `data-query-builder-path`, roles, accessible names
   and test ids, so every framework's embed runs it unchanged.
4. Once Vue and Angular have their examples apps, write it there too: a framework of
   `COMPLETE_FRAMEWORKS` (`examples/shared/e2e/available.ts`) that lacks it fails its spec.

## Anatomy of an example

A reader opens `index.tsx` and sees the logic first: what is rendered, how the query builder is
assembled, which API is called. How it looks is one click away, in `styles.ts`. The code panel
shows the example's files, the shared demo content it imports and nothing else.

- **The example assembles the query builder itself** (`<QueryBuilder.Root>` and its parts in
  `index.tsx`, its controls with the part hooks): `_kit/` never renders a primitive or calls a
  part hook (`tests/examples.test.ts`). Each example is whole on its own: a reader copies one
  folder (and the `_kit/` files it imports), never another example's.
- **Copyable imports only**: `react`, `@fragiola/query-builder-react` and its subpaths
  (`/drag-and-drop`, `/format/sql`, …), `lucide-react`, Fragiola UI through `#/components/ui/*` and
  `#/components/atoms/*`, `#/lib/cn`, `#/hooks/*`, and relative files.
- **Classes live in `styles.ts`**: no class string and no `cn()` in a `.tsx`. A part whose look
  follows its state reads its `data-*` (`data-not:`, `data-disabled:`, `data-dragging:`), or takes
  a function of its state (`className={styles.rule}`).
- **Theme-agnostic**: colours are Fragiola UI's palette roles (`bg-palette-base`,
  `text-palette-accent/85`), and sizes and shapes are the theme's `--qb-*` tokens (`gap-(--qb-gap)`,
  `ps-(--qb-indent)`, the branch lines' `--qb-branch-*`). Never a fixed colour.
- **A rule's element carries `palette-raised`**: Fragiola UI paints any `[data-invalid]` subtree in
  the danger palette, and the core marks an invalid rule `data-invalid` (D9). The palette class on
  the rule keeps its controls readable; the example shows the invalid state its own way.
- **The children function is stable**: declared outside the component (or `useCallback`), so an
  edit calls no child again (D5); so is the `item` props object of `QueryBuilder.Rules`.
- **Text is the app's**: field labels come from the app's field config (`_kit/fields.ts`), operator
  and combinator words from its own tables, announcements from `_kit/announce.ts`.
- **Names are the app's**: every group's `aria-label`, every control's (`Field`, `Operator`,
  `Value`), every icon button's.
