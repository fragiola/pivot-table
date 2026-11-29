import type { ExampleMeta } from "../meta-types";

export default {
    title: "Basic",
    description:
        "Sales grouped by region and country down, by year across, with subtotals and totals: you assemble the table's parts and format every number yourself.",
    category: "basics",
    order: 1,
    features: [
        "PivotTable.Root",
        "Table",
        "Rows",
        "Row",
        "HeaderCell",
        "Cell",
        "useGroupToggle",
        "Intl.NumberFormat",
    ],
    docs: "/docs/getting-started/first-pivot-table",
} satisfies ExampleMeta;
