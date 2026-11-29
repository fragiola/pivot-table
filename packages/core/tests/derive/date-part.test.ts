// `/derive` `datePart` (D9, D11): date parts in UTC or an IANA zone through `Intl`, across the DST
// changes, whatever the process' own zone (forced here, as the guidelines' date-time decision says).
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { type DatePart, datePart } from "../../src/derive/index";
import { modelOf } from "../fixture";

const processZone = process.env.TZ;
beforeAll(() => {
    process.env.TZ = "Asia/Kolkata";
});
afterAll(() => {
    process.env.TZ = processZone;
});

const at = (iso: string) => ({ when: iso });
const partsOf = (iso: string, parts: DatePart[], timeZone?: string) =>
    parts.map((part) =>
        datePart("when", part, timeZone ? { timeZone } : {})(at(iso)),
    );

describe("datePart", () => {
    it("reads in UTC by default, not in the process' zone", () => {
        expect(new Date("2026-01-01T00:00:00Z").getHours()).toBe(5);
        expect(
            partsOf("2025-12-31T23:30:00Z", [
                "year",
                "quarter",
                "month",
                "day",
                "weekday",
                "hour",
                "minute",
                "date",
                "year-month",
            ]),
        ).toEqual([2025, 4, 12, 31, 3, 23, 30, "2025-12-31", "2025-12"]);
    });

    it("gives the weekday as ISO (Monday 1, Sunday 7)", () => {
        expect(partsOf("2026-11-29T12:00:00Z", ["weekday"])).toEqual([7]);
        expect(partsOf("2026-11-30T12:00:00Z", ["weekday"])).toEqual([1]);
    });

    it("reads the wall clock of a zone across the spring change", () => {
        // New York, 2026-03-08: 02:00 EST jumps to 03:00 EDT (07:00Z)
        const ny = "America/New_York";
        expect(partsOf("2026-03-08T06:59:00Z", ["hour", "minute"], ny)).toEqual(
            [1, 59],
        );
        expect(partsOf("2026-03-08T07:00:00Z", ["hour", "minute"], ny)).toEqual(
            [3, 0],
        );
        expect(partsOf("2026-03-08T04:59:00Z", ["date"], ny)).toEqual([
            "2026-03-07",
        ]);
    });

    it("reads the repeated hour of the autumn change twice", () => {
        // New York, 2026-11-01: 02:00 EDT falls back to 01:00 EST (06:00Z)
        const ny = "America/New_York";
        expect(partsOf("2026-11-01T05:30:00Z", ["date", "hour"], ny)).toEqual([
            "2026-11-01",
            1,
        ]);
        expect(partsOf("2026-11-01T06:30:00Z", ["date", "hour"], ny)).toEqual([
            "2026-11-01",
            1,
        ]);
        expect(partsOf("2026-11-01T07:30:00Z", ["hour"], ny)).toEqual([2]);
    });

    it("reads a zone with a half-hour offset and the day it crosses", () => {
        expect(
            partsOf(
                "2026-06-30T20:00:00Z",
                ["date", "hour", "minute"],
                "Asia/Kolkata",
            ),
        ).toEqual(["2026-07-01", 1, 30]);
        expect(
            partsOf("2026-06-30T20:00:00Z", ["quarter"], "Asia/Kolkata"),
        ).toEqual([3]);
    });

    it("reads a Date, epoch milliseconds and a string, else the missing bucket", () => {
        const month = datePart("when", "month");
        const time = Date.UTC(2026, 4, 15);
        expect(month({ when: new Date(time) })).toBe(5);
        expect(month({ when: time })).toBe(5);
        expect(month({ when: "2026-05-15" })).toBe(5);
        expect(
            [undefined, null, "soon", Number.NaN, new Date(Number.NaN), {}].map(
                (when) => month({ when }),
            ),
        ).toEqual([null, null, null, null, null, null]);
    });

    it("refuses an unknown time zone when the config is written", () => {
        expect(() =>
            datePart("when", "day", { timeZone: "Mars/Olympus" }),
        ).toThrow(RangeError);
    });

    it("groups a model's columns as a derived field", () => {
        const model = modelOf(
            {
                cols: ["quarter"],
                values: [{ id: "n", aggregator: "count", fields: [] }],
            },
            {
                records: [
                    { when: "2026-01-10T10:00:00Z" },
                    { when: "2026-03-31T23:00:00Z" },
                    { when: "2026-08-01T00:00:00Z" },
                ],
                fields: [
                    {
                        name: "quarter",
                        derive: datePart("when", "quarter", {
                            timeZone: "Europe/Berlin",
                        }),
                    },
                ],
            },
        );
        expect(
            model
                .get("visible-cols")
                .filter((line) => line.kind === "leaf")
                .map((line) => [
                    line.key,
                    model.get("cell-by", {
                        rowKey: [],
                        colKey: line.key,
                        valueId: "n",
                    })?.value,
                ]),
        ).toEqual([
            [[1], 1],
            [[2], 1],
            [[3], 1],
        ]);
    });
});
