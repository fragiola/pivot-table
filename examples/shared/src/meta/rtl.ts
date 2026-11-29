import type { ExampleMeta } from "../meta-types";

export default {
    title: "Right to left",
    description:
        'The same table read right to left: dir="rtl" on the root mirrors the columns, the tree and the arrows; the Arabic words and digits are the app\'s, through Intl.',
    category: "interaction",
    order: 5,
    features: ["dir", "Intl.NumberFormat", "keyboard"],
    docs: "/docs/guides/rtl",
} satisfies ExampleMeta;
