import type { ExampleMeta } from "../meta-types";

export default {
    title: "Full UI",
    description:
        "The field list with drag and drop between the areas, a filter menu per field, an aggregator and fields per value, an order per axis and a live region: every control yours, wired by a part hook.",
    category: "interaction",
    order: 1,
    features: [
        "dragAndDrop",
        "DropIndicator",
        "useFieldFilter",
        "useValueControls",
        "useOrderControl",
        "onAnnounce",
        "Popover",
        "Select",
    ],
    docs: "/docs/concepts/composition",
} satisfies ExampleMeta;
