// Type fixtures (compiled by `pnpm typecheck`, never run): the pure subpaths (D11) take a typed
// model's config and table.
import { bin, datePart } from "../../src/derive/index";
import { toCsv, toJson, toTsv } from "../../src/export/index";
import {
    createPivotTableModel,
    type FieldConfig,
    type PivotTableModel,
} from "../../src/index";

interface Sale {
    readonly units: number;
    readonly at: string;
}

interface Types {
    readonly record: Sale;
    readonly field: "units" | "at" | "bucket" | "month";
}

declare const model: PivotTableModel<Types>;

export function fixtures() {
    const fields: FieldConfig<Types>[] = [
        { name: "bucket", derive: bin("units", 10) },
        {
            name: "month",
            derive: datePart("at", "year-month", { timeZone: "UTC" }),
        },
    ];
    createPivotTableModel<Types>({ version: 1 }, { records: [], fields });
    // @ts-expect-error: not a date part
    datePart("at", "fortnight");

    const table = model.get("table");
    toTsv(table) satisfies string;
    toCsv(table, { separator: ";", guardFormulas: true }) satisfies string;
    toJson(table) satisfies string;
    toCsv(table, {
        format: (value, item) =>
            item.part === "cell" ? `${item.cell.kind}:${String(value)}` : "",
    });
}
