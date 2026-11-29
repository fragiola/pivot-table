import type { ExampleMeta } from "../meta-types";

export default {
    title: "Keyboard",
    description:
        "One tab stop and a roving focus over every header and cell: the arrows walk the grid and the row tree, Enter or Space collapses a group on either axis, and a live region says what changed.",
    category: "interaction",
    order: 3,
    features: ["roving focus", "treegrid", "onAnnounce", "Kbd"],
    docs: "/docs/concepts/keyboard-and-accessibility",
} satisfies ExampleMeta;
