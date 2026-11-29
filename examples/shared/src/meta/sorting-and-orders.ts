import type { ExampleMeta } from "../meta-types";

export default {
    title: "Sorting and orders",
    description:
        "Months in the order of a fiscal year, an explicit order of the field, or ranked by their revenue; years newest first: each order is the configuration's, each button wired by useOrderControl.",
    category: "basics",
    order: 6,
    features: [
        "order.set",
        "useOrderControl",
        "FieldConfig.order",
        "naturalCompare",
    ],
    docs: "/docs/guides/filters-and-orders",
} satisfies ExampleMeta;
