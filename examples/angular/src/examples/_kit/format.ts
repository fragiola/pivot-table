// Numbers and dates as text, with `Intl`: the package formats nothing (a cell's value is a number,
// with its aggregator's `kind`), so how a value reads is the app's. Copy this file and change the
// locale, the currency or the styles freely.
import type { AggregatorKind, CellValue } from "@fragiola/pivot-table-angular";

/** How a value reads: money, a whole count, a measure, or a share. */
export type ValueStyle = "currency" | "integer" | "decimal" | "percent";

const OPTIONS: Record<ValueStyle, Intl.NumberFormatOptions> = {
    currency: {
        style: "currency",
        currency: "USD",
        maximumFractionDigits: 0,
    },
    integer: { maximumFractionDigits: 0 },
    decimal: { maximumFractionDigits: 1 },
    percent: { style: "percent", maximumFractionDigits: 1 },
};

const numberFormats = new Map<string, Intl.NumberFormat>();

/** One `Intl.NumberFormat` per locale and style, made once: a table formats thousands of cells. */
export function numberFormat(
    style: ValueStyle,
    locale = "en-US",
): Intl.NumberFormat {
    const id = `${locale}:${style}`;
    let format = numberFormats.get(id);
    if (!format) {
        format = new Intl.NumberFormat(locale, OPTIONS[style]);
        numberFormats.set(id, format);
    }
    return format;
}

/**
 * The style a value's cells read in: a share for a ratio, a whole number for a count, money for an
 * aggregate of a money field (`money`), else a measure.
 */
export function styleOf(
    kind: AggregatorKind | undefined,
    fields: readonly string[],
    money: readonly string[] = ["revenue"],
): ValueStyle {
    if (kind === "ratio") return "percent";
    if (kind === "count") return "integer";
    return fields.some((field) => money.includes(field))
        ? "currency"
        : "decimal";
}

/** A cell's value as text: numbers in `style`, a list joined, nothing for `null`. */
export function formatValue(
    value: CellValue,
    style: ValueStyle,
    locale = "en-US",
): string {
    if (value === null) return "";
    if (typeof value === "number") {
        return numberFormat(style, locale).format(value);
    }
    if (Array.isArray(value)) {
        return new Intl.ListFormat(locale, {
            style: "narrow",
            type: "unit",
        }).format(value.map(String));
    }
    return String(value);
}

const monthFormats = new Map<string, Intl.DateTimeFormat>();

/** A month's name (1 to 12) in a locale: `Mar`, `March`. */
export function monthName(
    month: number,
    locale = "en-US",
    width: "short" | "long" = "short",
): string {
    const id = `${locale}:${width}`;
    let format = monthFormats.get(id);
    if (!format) {
        format = new Intl.DateTimeFormat(locale, {
            month: width,
            timeZone: "UTC",
        });
        monthFormats.set(id, format);
    }
    return format.format(Date.UTC(2000, month - 1, 1));
}

/** A `YYYY-MM-DD` day in a locale (`Mar 4, 2024`), read in UTC so it never shifts by a zone. */
export function formatDate(day: string, locale = "en-US"): string {
    return new Intl.DateTimeFormat(locale, {
        dateStyle: "medium",
        timeZone: "UTC",
    }).format(new Date(`${day}T00:00:00Z`));
}
