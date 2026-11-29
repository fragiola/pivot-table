import type { ExampleMeta } from "../meta-types";

export default {
    title: "Derived fields",
    description:
        "The order's year and quarter read from its date, and its size binned from its units: fields computed once per record from the ones it has, then grouped like any other.",
    category: "data",
    order: 1,
    features: ["derive", "datePart", "bin", "FieldConfig"],
    docs: "/docs/guides/derived-fields",
} satisfies ExampleMeta;
