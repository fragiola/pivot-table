https://github.com/user-attachments/assets/0a41bb0c-9c27-477a-8af7-23348eb85d72

# Fragiola Pivot Table

Headless, accessible pivot table for the web: summarize a flat data set by dragging attributes into
rows and columns, aggregate values (count, sum, average, median, fractions of totals, ...), filter
attribute values, sort, and read subtotals and grand totals. A framework-free core
(`@fragiola/pivot-table`) with React, Vue and Angular adapters, part of the
[Fragiola](https://fragiola.com) ecosystem.

## Packages

| package | what it is |
| --- | --- |
| `@fragiola/pivot-table` | the framework-free core: the pivot document, the model and its commands, the computation, the engine, the opt-in features and the `/derive` and `/export` helpers |
| `@fragiola/pivot-table-react` | composable React 19 primitives and part hooks over the core |
| `@fragiola/pivot-table-vue` | composable Vue 3.5 components and composables over the core |
| `@fragiola/pivot-table-angular` | standalone, zoneless Angular 22 directives over the core |

Documentation, guides and live examples: **<https://fragiola.com/pivot-table>**. Releases go to npm
through Changesets and npm trusted publishing ([`docs/releasing.md`](docs/releasing.md)).

## Licence

MIT
