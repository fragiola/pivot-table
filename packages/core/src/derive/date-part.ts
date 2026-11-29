// `datePart(field, part, { timeZone? })` (D9, D11): a date field grouped by a part of its date, in UTC
// or an IANA time zone through `Intl` only (`../guidelines/decisions.md#date-time`): the zone's
// offset is read once per zone and quarter hour from `Intl.DateTimeFormat#formatToParts`, then the
// wall clock is plain arithmetic. Parts are numbers or ISO-like keys, never names: a month's or a
// weekday's name is the app's formatting (D9). The process' own time zone is never read.
import type { Scalar } from "../document/scalar";
import { fieldValue } from "./field-value";

/** A part of a date: numbers, or the sortable keys `"YYYY-MM-DD"` and `"YYYY-MM"`. */
export type DatePart =
    | "year"
    | "quarter"
    | "month"
    | "day"
    | "weekday"
    | "hour"
    | "minute"
    | "date"
    | "year-month";

/** Where the date parts are read. */
export interface DatePartOptions {
    /** an IANA time zone (`"Europe/Lisbon"`); UTC when omitted */
    readonly timeZone?: string;
}

const QUARTER_HOUR = 15 * 60 * 1000;

/** An instant in epoch milliseconds: a `Date`, a number, or a string `Date.parse` reads. */
function instantOf(value: unknown): number | undefined {
    const time =
        value instanceof Date
            ? value.getTime()
            : typeof value === "string"
              ? Date.parse(value)
              : value;
    return typeof time === "number" && Number.isFinite(time) ? time : undefined;
}

/** The zone's offset from UTC at an instant, in ms, cached per quarter hour (offsets change on one). */
function offsetReader(timeZone: string): (time: number) => number {
    const format = new Intl.DateTimeFormat("en-US", {
        timeZone,
        hourCycle: "h23",
        year: "numeric",
        month: "numeric",
        day: "numeric",
        hour: "numeric",
        minute: "numeric",
        second: "numeric",
        era: "short",
    });
    const offsets = new Map<number, number>();
    return (time) => {
        const slot = Math.floor(time / QUARTER_HOUR);
        let offset = offsets.get(slot);
        if (offset === undefined) {
            const start = slot * QUARTER_HOUR;
            const parts: Record<string, string> = {};
            for (const { type, value } of format.formatToParts(start)) {
                parts[type] = value;
            }
            const year = Number(parts.year);
            const wall = Date.UTC(
                parts.era === "BC" ? 1 - year : year,
                Number(parts.month) - 1,
                Number(parts.day),
                Number(parts.hour),
                Number(parts.minute),
                Number(parts.second),
            );
            offset = wall - start;
            offsets.set(slot, offset);
        }
        return offset;
    };
}

const pad = (number: number, length: number) =>
    String(number).padStart(length, "0");

/** The part of a wall clock (a `Date` read in UTC). */
function partOf(wall: Date, part: DatePart): Scalar {
    const month = wall.getUTCMonth() + 1;
    switch (part) {
        case "year":
            return wall.getUTCFullYear();
        case "quarter":
            return Math.ceil(month / 3);
        case "month":
            return month;
        case "day":
            return wall.getUTCDate();
        case "weekday":
            // ISO: Monday is 1, Sunday 7
            return wall.getUTCDay() || 7;
        case "hour":
            return wall.getUTCHours();
        case "minute":
            return wall.getUTCMinutes();
        case "date":
            return `${pad(wall.getUTCFullYear(), 4)}-${pad(month, 2)}-${pad(wall.getUTCDate(), 2)}`;
        case "year-month":
            return `${pad(wall.getUTCFullYear(), 4)}-${pad(month, 2)}`;
    }
}

/**
 * A `derive` function for the fields config: the `part` of the record's `field` (a `Date`, epoch
 * milliseconds, or a string `Date.parse` reads: give a time-of-day string its offset) in UTC or
 * `options.timeZone`; `null` when it holds no date. Throws a `RangeError` for an unknown time zone
 * (`Intl`'s, when the config is written).
 */
export function datePart(
    field: string,
    part: DatePart,
    options: DatePartOptions = {},
): (record: object) => Scalar {
    const { timeZone } = options;
    const offsetAt =
        timeZone === undefined || timeZone === "UTC"
            ? () => 0
            : offsetReader(timeZone);
    return (record) => {
        const time = instantOf(fieldValue(record, field));
        if (time === undefined) return null;
        return partOf(new Date(time + offsetAt(time)), part);
    };
}
