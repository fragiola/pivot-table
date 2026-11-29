// `/export` (D11): the computed table as TSV, CSV and JSON, raw values or the app's format.
import { describe, expect, it } from "vitest";
import {
    type ExportItem,
    textOf,
    toCsv,
    toJson,
    toTsv,
} from "../../src/export/index";
import type { CellValue } from "../../src/index";
import { modelOf } from "../fixture";

const sumCrates = [{ id: "s", aggregator: "sum", fields: ["crates"] }];

/** Pickings whose names a CSV or TSV must quote, escape or guard. */
const AWKWARD = [
    { fruit: 'say "pear"', crates: 1 },
    { fruit: "a,b", crates: 2 },
    { fruit: "two\nlines", crates: 3 },
    { fruit: "tab\there", crates: 4 },
    { fruit: "back\\slash", crates: 5 },
    { fruit: "=HYPERLINK(1)", crates: 6 },
    { fruit: "+1", crates: 7 },
    { fruit: "-x", crates: -8 },
    { fruit: "@me", crates: 9 },
];

/** Two grades, one of them the missing bucket. */
const HARVEST_GRADES = [
    { grade: "A", crates: 3 },
    { grade: null, crates: -1 },
];

const awkwardTable = () =>
    modelOf({ rows: ["fruit"], values: sumCrates }, { records: AWKWARD }).get(
        "table",
    );

describe("toTsv", () => {
    it("writes the head, the row headers and the cells, raw", () => {
        const table = modelOf({
            rows: ["orchard"],
            cols: ["season"],
            values: sumCrates,
        }).get("table");
        expect(toTsv(table)).toBe(
            "\t2024\t2025\t\n" +
                "North\t16\t26\t42\n" +
                "South\t27\t31\t58\n" +
                "\t43\t57\t100\n",
        );
    });

    it("escapes tabs, line breaks and backslashes inside a value", () => {
        const lines = toTsv(awkwardTable()).split("\n");
        expect(lines).toContain("two\\nlines\t3");
        expect(lines).toContain("tab\\there\t4");
        expect(lines).toContain("back\\\\slash\t5");
        expect(
            lines.slice(0, -1).every((line) => line.split("\t").length === 2),
        ).toBe(true);
    });

    it("lays a tabular layout's spans out as merged cells, and several values", () => {
        const table = modelOf({
            rows: ["orchard", "fruit"],
            cols: ["season"],
            rowLayout: "tabular",
            filters: { fruit: { include: ["apple"] } },
            values: [
                ...sumCrates,
                { id: "n", aggregator: "count", fields: [] },
            ],
        }).get("table");
        expect(toTsv(table).split("\n")).toEqual([
            "\t\t2024\t\t2025\t\t\t",
            "\t\ts\tn\ts\tn\ts\tn",
            "North\tapple\t10\t1\t14\t1\t24\t2",
            "\tNorth\t10\t1\t14\t1\t24\t2",
            "South\tapple\t22\t2\t12\t1\t34\t3",
            "\tSouth\t22\t2\t12\t1\t34\t3",
            "\t\t32\t3\t26\t2\t58\t5",
            "",
        ]);
    });
});

describe("toCsv", () => {
    it("quotes a field with a quote, a separator or a line break (RFC 4180)", () => {
        const csv = toCsv(awkwardTable());
        expect(csv.endsWith("\r\n")).toBe(true);
        const lines = csv.split("\r\n");
        expect(lines).toContain('"say ""pear""",1');
        expect(lines).toContain('"a,b",2');
        expect(lines).toContain('"two\nlines",3');
        expect(lines).toContain("tab\there,4");
        expect(lines).toContain("=HYPERLINK(1),6");
    });

    it("takes another separator and newline, quoting on that separator", () => {
        const csv = toCsv(awkwardTable(), { separator: ";", newline: "\n" });
        expect(csv.split("\n")).toContain("a,b;2");
        expect(csv).not.toContain("\r");
        const semi = modelOf(
            { rows: ["fruit"], values: sumCrates },
            { records: [{ fruit: "x;y", crates: 1 }] },
        ).get("table");
        expect(toCsv(semi, { separator: ";" })).toContain('"x;y";1');
    });

    it("guards a text a spreadsheet would run as a formula, never a number", () => {
        const lines = toCsv(awkwardTable(), { guardFormulas: true }).split(
            "\r\n",
        );
        expect(lines).toEqual(
            expect.arrayContaining([
                "'=HYPERLINK(1),6",
                "'+1,7",
                "'-x,-8",
                "'@me,9",
                '"say ""pear""",1',
            ]),
        );
        const tabbed = modelOf(
            { rows: ["fruit"], values: sumCrates },
            { records: [{ fruit: "\t=1", crates: 1 }] },
        ).get("table");
        expect(toTsv(tabbed, { guardFormulas: true })).toContain("'\\t=1\t1");
    });

    it("writes what the app's format gives, guarding its text too", () => {
        const items: ExportItem["part"][] = [];
        const format = (value: CellValue, item: ExportItem) => {
            items.push(item.part);
            if (item.part === "header-cell" && item.header.kind === "total") {
                return "Total";
            }
            if (value === null) return "(none)";
            return typeof value === "number" ? value.toFixed(1) : textOf(value);
        };
        const table = modelOf(
            { rows: ["grade"], values: sumCrates },
            { records: HARVEST_GRADES },
        ).get("table");
        expect(
            toCsv(table, { format, guardFormulas: true }).split("\r\n"),
        ).toEqual([",Total", "A,3.0", "(none),-1.0", "Total,2.0", ""]);
        expect(new Set(items)).toEqual(new Set(["header-cell", "cell"]));
    });
});

describe("toJson", () => {
    it('round-trips get("table")', () => {
        const table = modelOf({
            rows: ["orchard", "fruit"],
            cols: ["season"],
            values: [
                ...sumCrates,
                { id: "u", aggregator: "listUnique", fields: ["grade"] },
            ],
        }).get("table");
        expect(JSON.parse(toJson(table))).toEqual(table);
    });

    it("joins a list's items by default", () => {
        expect(textOf(["A", 1, true, null])).toBe("A, 1, true, ");
        expect(textOf(null)).toBe("");
    });
});
