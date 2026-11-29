import type { ExampleMeta } from "../meta-types";

export default {
    title: "Multiple values",
    description:
        "Revenue, units and the average order side by side, each read in its own style, as a header level across or down.",
    category: "basics",
    order: 2,
    features: [
        "values",
        "values.set-axis",
        "sum",
        "average",
        "SegmentedControl",
    ],
    docs: "/docs/concepts/aggregators",
} satisfies ExampleMeta;
