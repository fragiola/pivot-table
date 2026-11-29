import type { ExampleMeta } from "../meta-types";

export default {
    title: "Controlled and persistence",
    description:
        "The app holds the configuration, hears every change the table makes and makes its own, and saves each one in the browser's storage, restored on the next visit: app code you copy.",
    category: "data",
    order: 4,
    features: [
        "config",
        "onConfigChange",
        "validatePivotTable",
        "localStorage",
    ],
    docs: "/docs/guides/persistence-and-undo",
} satisfies ExampleMeta;
