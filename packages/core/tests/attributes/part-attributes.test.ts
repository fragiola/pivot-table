// The part attributes and the grid (D6, D7): computed from the state alone, in Node (a server
// render has them), the same record while the grid is the same.
import { describe, expect, it } from "vitest";
import { modelOf } from "../fixture";

const sumCrates = [{ id: "s", aggregator: "sum", fields: ["crates"] }];
const nested = {
    rows: ["orchard", "fruit"],
    cols: ["season"],
    values: sumCrates,
};

describe("the grid", () => {
    it("places the head, the header columns and the lines", () => {
        const grid = modelOf(nested).get("grid");
        expect(grid).toMatchObject({
            rowLayout: "compact",
            headRowCount: 1,
            headerColCount: 1,
            rowCount: 10,
            colCount: 4,
        });
        const tabular = modelOf({ ...nested, rowLayout: "tabular" }).get(
            "grid",
        );
        expect(tabular.headerColCount).toBe(2);
        expect(tabular.rowCount).toBe(1 + 9);
    });

    it("lists a row's parts: the corner and the column headers, or the row headers and cells", () => {
        const model = modelOf({ ...nested, rowLayout: "tabular" });
        const head = model.get("row-cells-by", { rowIndex: 0 });
        expect(head.map((c) => c.part)).toEqual([
            "corner",
            "header-cell",
            "header-cell",
            "header-cell",
        ]);
        expect(head[0]).toMatchObject({ rowSpan: 1, colSpan: 2 });
        const first = model.get("row-cells-by", { rowIndex: 1 });
        expect(first.map((c) => c.part)).toEqual([
            "header-cell",
            "header-cell",
            "cell",
            "cell",
            "cell",
        ]);
        // North spans its three fruits and its subtotal
        expect(first[0]).toMatchObject({
            rowIndex: 1,
            colIndex: 0,
            rowSpan: 4,
        });
        const second = model.get("row-cells-by", { rowIndex: 2 });
        expect(second.map((c) => c.part)).toEqual([
            "header-cell",
            "cell",
            "cell",
            "cell",
        ]);
        expect(model.get("row-cells-by", { rowIndex: 1 })).toBe(first);
    });

    it("repeats a header cut by a window's first line, continued", () => {
        const model = modelOf({ ...nested, rowLayout: "tabular" });
        const cut = model.get("row-cells-by", {
            rowIndex: 3,
            range: { rowStart: 2, colStart: 1, colEnd: 2 },
        });
        expect(cut.map((c) => c.part)).toEqual([
            "header-cell",
            "header-cell",
            "cell",
        ]);
        expect(cut[0]).toMatchObject({
            continued: true,
            rowIndex: 3,
            rowSpan: 2,
        });
        expect(cut[2]).toMatchObject({ part: "cell", col: 1, colIndex: 3 });
        const attributes = model.get("header-attributes-by", {
            axis: "rows",
            index: (cut[0] as { index: number }).index,
            from: 2,
        });
        expect(attributes).toMatchObject({
            "data-continued": "",
            rowspan: 2,
            "data-row-index": 3,
        });
    });
});

describe("the part attributes", () => {
    it("makes a compact table a treegrid: group rows with a level and expanded state", () => {
        const model = modelOf({
            ...nested,
            collapsed: { rows: [["South"]] },
        });
        expect(model.get("part-attributes-by", { part: "table" })).toEqual({
            "data-pivot-table-part": "table",
            role: "treegrid",
        });
        expect(model.get("row-attributes-by", { rowIndex: 1 })).toEqual({
            "data-pivot-table-part": "row",
            role: "row",
            "aria-level": 1,
            "aria-expanded": "true",
            "data-pivot-table-path": "/0",
            "data-axis": "rows",
            "data-level": 1,
            "data-row-index": 1,
            "data-subtotal": "",
            "data-expanded": "",
        });
        const leaf = model.get("row-attributes-by", { rowIndex: 2 });
        expect(leaf["aria-level"]).toBe(2);
        expect(leaf["aria-expanded"]).toBe(undefined);
        expect(leaf["data-pivot-table-path"]).toBe("/0/0");
        const south = model.get("row-attributes-by", { rowIndex: 5 });
        expect(south).toMatchObject({
            "aria-expanded": "false",
            "data-collapsed": "",
        });
        expect(south["data-expanded"]).toBe(undefined);
        const total = model.get("row-attributes-by", { rowIndex: 6 });
        expect(total).toMatchObject({ "aria-level": 1, "data-total": "" });
        expect(total["data-pivot-table-path"]).toBe(undefined);
    });

    it("makes a tabular table a grid with row-spanning row headers, no tree state", () => {
        const model = modelOf({ ...nested, rowLayout: "tabular" });
        expect(model.get("part-attributes-by", { part: "table" }).role).toBe(
            "grid",
        );
        const row = model.get("row-attributes-by", { rowIndex: 1 });
        expect(row["aria-level"]).toBe(undefined);
        expect(row["aria-expanded"]).toBe(undefined);
        const north = model.get("header-attributes-by", {
            axis: "rows",
            index: model
                .get("row-headers")
                .findIndex((h) => h.kind === "group" && h.key[0] === "North"),
        });
        expect(north).toEqual({
            "data-pivot-table-part": "header-cell",
            role: "rowheader",
            rowspan: 4,
            "data-pivot-table-path": "/0",
            "data-axis": "rows",
            "data-level": 0,
            "data-row-index": 1,
            "data-col-index": 0,
            "data-expanded": "",
        });
        expect(model.get("part-attributes-by", { part: "corner" })).toEqual({
            "data-pivot-table-part": "corner",
            colspan: 2,
        });
    });

    it("gives column headers their spans, and cells their positions and state", () => {
        const model = modelOf({
            rows: ["orchard"],
            cols: ["season", "fruit"],
            values: sumCrates,
        });
        const headers = model.get("col-headers");
        const y2024 = headers.findIndex(
            (h) => h.kind === "group" && h.key[0] === 2024,
        );
        expect(
            model.get("header-attributes-by", { axis: "cols", index: y2024 }),
        ).toMatchObject({
            role: "columnheader",
            colspan: 4,
            "data-row-index": 0,
            "data-col-index": 1,
        });
        const subtotal = model
            .get("visible-cols")
            .findIndex((line) => line.kind === "subtotal");
        expect(
            model.get("cell-attributes-by", { row: 0, col: subtotal }),
        ).toEqual({
            "data-pivot-table-part": "cell",
            role: "gridcell",
            "data-row-index": 2,
            "data-col-index": 1 + subtotal,
            "data-value-id": "s",
            "data-subtotal": "",
        });
        const last = model.get("grid").cols.length - 1;
        expect(
            model.get("cell-attributes-by", { row: 2, col: last })[
                "data-total"
            ],
        ).toBe("");
    });

    it('marks the missing bucket, apart from the string "null"', () => {
        const model = modelOf({ rows: ["grade"], values: sumCrates });
        const headers = model.get("row-headers");
        const missing = headers.findIndex((h) => h.key[0] === null);
        const text = headers.findIndex((h) => h.key[0] === "null");
        expect(
            model.get("header-attributes-by", { axis: "rows", index: missing })[
                "data-missing"
            ],
        ).toBe("");
        expect(
            model.get("header-attributes-by", { axis: "rows", index: text })[
                "data-missing"
            ],
        ).toBe(undefined);
    });

    it("describes the field list: areas, fields, values, toggles", () => {
        const model = modelOf({
            ...nested,
            filters: { grade: { exclude: ["C"] } },
            collapsed: { rows: [["North"]] },
        });
        expect(model.get("root-attributes")).toEqual({
            "data-pivot-table-part": "root",
            "data-row-layout": "compact",
        });
        expect(model.get("area-attributes-by", { area: "rows" })).toEqual({
            "data-pivot-table-part": "area",
            "data-area": "rows",
        });
        expect(model.get("field-attributes-by", { field: "fruit" })).toEqual({
            "data-pivot-table-part": "field",
            "data-field": "fruit",
            "data-area": "rows",
        });
        expect(
            model.get("field-attributes-by", { field: "grade" }),
        ).toMatchObject({ "data-area": "unused", "data-filtered": "" });
        expect(model.get("field-attributes-by", { field: "nope" })).toBe(
            undefined,
        );
        expect(model.get("value-attributes-by", { valueId: "s" })).toEqual({
            "data-pivot-table-part": "value",
            "data-area": "values",
            "data-value-id": "s",
        });
        expect(
            model.get("toggle-attributes-by", { axis: "rows", key: ["North"] }),
        ).toEqual({
            "data-pivot-table-part": "toggle",
            "data-axis": "rows",
            "aria-expanded": "false",
            "data-collapsed": "",
            tabindex: -1,
        });
        expect(
            model.get("part-attributes-by", {
                part: "drop-indicator",
                area: "cols",
            }),
        ).toEqual({
            "data-pivot-table-part": "drop-indicator",
            "aria-hidden": "true",
            "data-area": "cols",
        });
        expect(
            model.get("part-attributes-by", {
                part: "spacer",
                axis: "rows",
                side: "after",
            }),
        ).toEqual({
            "data-pivot-table-part": "spacer",
            "aria-hidden": "true",
            "data-axis": "rows",
            "data-side": "after",
        });
    });

    it("keeps a record's identity while the grid is the same, and renews it when it changes", () => {
        const model = modelOf(nested);
        const before = model.get("row-attributes-by", { rowIndex: 1 });
        // a new aggregator lays nothing out again
        model.run("value.set-aggregator", { valueId: "s", aggregator: "max" });
        expect(model.get("row-attributes-by", { rowIndex: 1 })).toBe(before);
        model.run("group.toggle", { axis: "rows", key: ["North"] });
        const after = model.get("row-attributes-by", { rowIndex: 1 });
        expect(after).not.toBe(before);
        expect(after["aria-expanded"]).toBe("false");
    });
});
