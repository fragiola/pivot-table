import type { ExampleMeta } from "../meta-types";

export default {
    title: "Large data",
    description:
        "100,000 sales in about 1,200 rows: the records are indexed and grouped once, and virtualization() renders only the rows and columns in view, the head and the row headers sticky.",
    category: "interaction",
    order: 4,
    features: [
        "virtualization",
        "100,000 records",
        "sticky headers",
        "aria-rowcount",
    ],
    docs: "/docs/guides/virtualization",
    layout: "fill",
    height: 560,
} satisfies ExampleMeta;
