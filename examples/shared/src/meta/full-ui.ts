import type { ExampleMeta } from "../meta-types";

export default {
    title: "Full UI",
    description:
        "A pivot builder: the areas frame the table, fields drag between them with a chip following the pointer and a line where they will drop, empty areas say what to drop, a filter menu per field, a menu per value, an order per axis and a live region. Every control yours, wired by a part hook.",
    category: "interaction",
    order: 1,
    features: [
        "dragAndDrop",
        "DropIndicator",
        "DragPreview",
        "useFieldFilter",
        "useValueControls",
        "useOrderControl",
        "onAnnounce",
        "Popover",
        "Select",
    ],
    docs: "/docs/concepts/composition",
} satisfies ExampleMeta;
