import type { ExampleMeta } from "../meta-types";

export default {
    title: "Tabular layout",
    description:
        "One header column per row field, each group's header spanning its rows with its subtotal below, beside the compact tree of the same configuration.",
    category: "basics",
    order: 4,
    features: ["rowLayout", "layout.set", "rowspan", "grid", "treegrid"],
    docs: "/docs/guides/subtotals-and-layouts",
} satisfies ExampleMeta;
