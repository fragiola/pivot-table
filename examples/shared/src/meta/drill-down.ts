import type { ExampleMeta } from "../meta-types";

export default {
    title: "Drill-down",
    description:
        "A click or Enter on a cell opens the sales behind it in a dialog: the records come from the cell's row and column keys, and the cell is your own element wired by useCell.",
    category: "interaction",
    order: 2,
    features: ["cell-records-by", "useCell", "Dialog", "aria-haspopup"],
    docs: "/docs/concepts/records-and-fields",
} satisfies ExampleMeta;
