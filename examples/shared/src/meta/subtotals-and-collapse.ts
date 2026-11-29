import type { ExampleMeta } from "../meta-types";

export default {
    title: "Subtotals and collapse",
    description:
        "Subtotals at every level and totals on both axes, switched on and off, and groups collapsed one by one or all at once: every level is aggregated once, collapsing only hides lines.",
    category: "basics",
    order: 3,
    features: [
        "totals.set",
        "group.toggle",
        "groups.collapse-all",
        "groups.expand-all",
        "useGroupToggle",
    ],
    docs: "/docs/guides/subtotals-and-layouts",
} satisfies ExampleMeta;
