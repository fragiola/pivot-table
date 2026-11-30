// The sales data's fields as the app shows them: their configuration (datatypes, where each may
// go) and their words. The package has no text: a field's label, a key's label (a month's name,
// the missing bucket's), an aggregator's and an area's name are all the app's.
import type {
    AreaName,
    FieldConfig,
    KeyPath,
    LineKind,
    Scalar,
} from "@fragiola/pivot-table-angular";
import { monthName } from "./format";

/** The sales fields: the numbers only as values, the rest anywhere. */
export const SALES_FIELDS: readonly FieldConfig[] = [
    { name: "region", datatype: "string" },
    { name: "country", datatype: "string" },
    { name: "category", datatype: "string" },
    { name: "product", datatype: "string" },
    { name: "channel", datatype: "string" },
    { name: "year", datatype: "number" },
    { name: "quarter", datatype: "number" },
    { name: "month", datatype: "number" },
    { name: "date", datatype: "string", areas: ["values"] },
    { name: "units", datatype: "number", areas: ["values"] },
    { name: "revenue", datatype: "number", areas: ["values"] },
];

/** What a field holds, for its icon: a number, a text, or a date. */
export type FieldKind = "number" | "text" | "date";

/** The calendar's fields: numbers (a year, a month) or text (a day), read as dates. */
const DATE_FIELDS: ReadonlySet<string> = new Set([
    "year",
    "quarter",
    "month",
    "date",
]);

/** A field's kind, from its datatype in the fields configuration (the calendar's are dates). */
export function fieldKind(field: string): FieldKind {
    const config = SALES_FIELDS.find((each) => each.name === field);
    if (config?.datatype === "date" || DATE_FIELDS.has(field)) return "date";
    return config?.datatype === "number" ? "number" : "text";
}

const FIELD_LABELS: Readonly<Record<string, string>> = {
    region: "Region",
    country: "Country",
    category: "Category",
    product: "Product",
    channel: "Channel",
    year: "Year",
    quarter: "Quarter",
    month: "Month",
    date: "Date",
    units: "Units",
    revenue: "Revenue",
};

/** A field's label. */
export function fieldLabel(field: string): string {
    return FIELD_LABELS[field] ?? field;
}

/** A key's label: a month's name, a quarter's `Q2`, the missing bucket's `Not set`. */
export function keyLabel(field: string | undefined, value: Scalar): string {
    if (value === null) return "Not set";
    if (field === "month" && typeof value === "number") {
        return monthName(value);
    }
    if (field === "quarter") return `Q${value}`;
    return String(value);
}

/**
 * A header's label: its key's last part (by the field at its level), or the words for a total or
 * a group's subtotal.
 */
export function headerLabel(
    header: { key: KeyPath; kind: LineKind | "value" },
    fields: readonly string[],
): string {
    const { key, kind } = header;
    if (kind === "total") return "Total";
    const last = keyLabel(fields[key.length - 1], key.at(-1) ?? null);
    return kind === "subtotal" ? `${last} total` : last;
}

const AGGREGATOR_LABELS: Readonly<Record<string, string>> = {
    count: "Count",
    countUnique: "Count unique",
    listUnique: "List unique",
    sum: "Sum",
    average: "Average",
    min: "Minimum",
    max: "Maximum",
    first: "First",
    last: "Last",
    sumOverSum: "Sum over sum",
    fractionOfTotal: "Share of total",
    fractionOfRow: "Share of row",
    fractionOfColumn: "Share of column",
    median: "Median",
    quantile: "Quantile",
    variance: "Variance",
    stdev: "Standard deviation",
};

/** An aggregator's name. */
export function aggregatorLabel(id: string): string {
    return AGGREGATOR_LABELS[id] ?? id;
}

/** A value's label: `Sum of Revenue`, `Count`. */
export function valueLabel(value: {
    aggregator: string;
    fields: readonly string[];
}): string {
    const name = aggregatorLabel(value.aggregator);
    return value.fields.length === 0
        ? name
        : `${name} of ${value.fields.map(fieldLabel).join(" over ")}`;
}

/** An area's name. */
export const AREA_LABELS: Readonly<Record<AreaName, string>> = {
    unused: "Fields",
    rows: "Rows",
    cols: "Columns",
    values: "Values",
};
