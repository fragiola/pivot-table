import type { ExampleMeta } from "../meta-types";

export default {
    title: "Heatmap",
    description:
        "Each cell painted by its place between the smallest and the largest value of the table, its row or its column: the scale is data from the model, the colour is the app's.",
    category: "basics",
    order: 5,
    features: ["value-scale-by", "useCell", "createContext"],
    docs: "/docs/guides/heatmaps",
} satisfies ExampleMeta;
