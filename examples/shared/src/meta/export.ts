import type { ExampleMeta } from "../meta-types";

export default {
    title: "Export",
    description:
        "The table as CSV or TSV, laid out as it shows: download it, copy it for a spreadsheet, or read it below. The numbers stay numbers; the labels are the app's.",
    category: "data",
    order: 3,
    features: ["toCsv", "toTsv", 'get("table")', "guardFormulas", "format"],
    docs: "/docs/guides/export",
} satisfies ExampleMeta;
