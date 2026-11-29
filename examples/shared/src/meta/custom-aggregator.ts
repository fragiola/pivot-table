import type { ExampleMeta } from "../meta-types";

export default {
    title: "Custom aggregator",
    description:
        "A share of orders over a threshold, written as a plain spec with defineAggregator and an option per value, beside the built-in sum and the median from the statistics subpath.",
    category: "data",
    order: 2,
    features: [
        "defineAggregator",
        "AggregatorOptions",
        "median",
        "kind: ratio",
    ],
    docs: "/docs/concepts/aggregators",
} satisfies ExampleMeta;
