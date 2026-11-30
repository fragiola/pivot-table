// The part attributes (D6, D7): what every element of a pivot table carries, computed from the
// state alone (a server render and the first render before an engine have them), so every adapter
// spreads the same record. `data-pivot-table-part` on every element, `data-pivot-table-path` on
// rows and header cells, the positions (`data-axis`, `data-level`, `data-area`, `data-field`,
// `data-value-id`, `data-row-index`, `data-col-index`), boolean state present (`""`) or absent,
// and the roles: a compact table is a `treegrid` (its group rows with `aria-level` and
// `aria-expanded`), a tabular one a `grid`. An engine adds the view's state (the tab stop, the
// features'). A record keeps its identity while the grid (or the fields) it is read from does.
import type { HeaderCell, VisibleLine } from "../compute/compute-types";
import { weakSlot } from "../compute/memo";
import { keyOf } from "../document/key-path";
import type { Axis, KeyPath } from "../document/pivot-table-types";
import type { FieldInfo } from "../fields/field-types";
import { freeze } from "../state/store";
import {
    cornerPlace,
    type GridCell,
    type GridWindow,
    headerPlace,
    rowCells,
    type TableGrid,
} from "./table-grid";

/** The parts of a pivot table (D7). */
export type PartName =
    | "root"
    | "areas"
    | "area"
    | "field"
    | "value"
    | "table"
    | "head"
    | "body"
    | "row"
    | "corner"
    | "header-cell"
    | "cell"
    | "toggle"
    | "drop-indicator"
    | "drag-preview"
    | "spacer";

/** The areas of the field list: the axes, the values, and the fields on neither axis. */
export type AreaName = "unused" | "rows" | "cols" | "values";

/** The attributes whose value is a number: positions, levels, spans, counts, the tab index. */
export interface NumberAttributes {
    "data-row-index"?: number | undefined;
    "data-col-index"?: number | undefined;
    "data-level"?: number | undefined;
    "data-index"?: number | undefined;
    "aria-level"?: number | undefined;
    "aria-rowindex"?: number | undefined;
    "aria-colindex"?: number | undefined;
    "aria-rowcount"?: number | undefined;
    "aria-colcount"?: number | undefined;
    colspan?: number | undefined;
    rowspan?: number | undefined;
    tabindex?: number | undefined;
}

/** The boolean state attributes: present (`""`) or absent (D7). */
export interface FlagAttributes {
    "data-subtotal"?: "" | undefined;
    "data-total"?: "" | undefined;
    "data-collapsed"?: "" | undefined;
    "data-expanded"?: "" | undefined;
    "data-missing"?: "" | undefined;
    "data-continued"?: "" | undefined;
    "data-filtered"?: "" | undefined;
    "data-focused"?: "" | undefined;
    "data-dragging"?: "" | undefined;
    "data-drop-target"?: "" | undefined;
}

/** The attributes whose value is text. */
export interface TextAttributes {
    "data-pivot-table-part"?: PartName | undefined;
    "data-pivot-table-path"?: string | undefined;
    "data-axis"?: Axis | undefined;
    "data-area"?: AreaName | undefined;
    "data-field"?: string | undefined;
    "data-value-id"?: string | undefined;
    "data-side"?: "before" | "after" | undefined;
    "data-row-layout"?: "compact" | "tabular" | undefined;
    /** a drop indicator's line: across items side by side, or along items stacked */
    "data-orientation"?: "horizontal" | "vertical" | undefined;
    role?: string | undefined;
    "aria-hidden"?: "true" | undefined;
    "aria-expanded"?: "true" | "false" | undefined;
}

/**
 * An element's attributes, as a feature writes them: the library's typed by kind (numbers, flags,
 * text), any other a string or a number; `undefined` for one left out.
 */
export interface MutableAttributes
    extends NumberAttributes,
        FlagAttributes,
        TextAttributes {
    [attribute: string]: string | number | undefined;
}

/** An element's attributes, as a part reads them. */
export type PartAttributes = Readonly<MutableAttributes>;

/** The parts that stand for no entity, as `part-attributes-by` takes them. */
export type StructuralPart =
    | "areas"
    | "table"
    | "head"
    | "body"
    | "corner"
    | "drop-indicator"
    | "drag-preview"
    | "spacer";

/** The attribute keys of the model (and of an engine, which adds the view's state). */
export interface AttributesGetMap {
    /** the root element's */
    "root-attributes": { payload: undefined; result: PartAttributes };
    /** a part that stands for no entity: the table, its head and body, the corner, ... */
    "part-attributes-by": {
        payload: {
            part: StructuralPart;
            /** the drop indicator's area */
            area?: AreaName;
            /** a spacer's axis and side (the lines a virtual window leaves out before or after it) */
            axis?: Axis;
            side?: "before" | "after";
        };
        result: PartAttributes;
    };
    /** a row of the grid: a head row, or a row line's */
    "row-attributes-by": {
        payload: { rowIndex: number };
        result: PartAttributes;
    };
    /** a header cell, by its axis and its index in `row-headers` / `col-headers` */
    "header-attributes-by": {
        payload: {
            axis: Axis;
            index: number;
            /** a window's first line along the axis: a header it cuts is `data-continued` */
            from?: number;
        };
        result: PartAttributes;
    };
    /** a value cell, by its row line's and column line's indexes */
    "cell-attributes-by": {
        payload: { row: number; col: number };
        result: PartAttributes;
    };
    /** a group header's collapse toggle (an app button wired by a part hook) */
    "toggle-attributes-by": {
        payload: { axis: Axis; key: KeyPath };
        result: PartAttributes;
    };
    /** an area of the field list */
    "area-attributes-by": {
        payload: { area: AreaName };
        result: PartAttributes;
    };
    /** a field in the field list */
    "field-attributes-by": {
        payload: { field: string };
        result: PartAttributes | undefined;
    };
    /** a value in the values area */
    "value-attributes-by": {
        payload: { valueId: string };
        result: PartAttributes | undefined;
    };
    /** the table as a grid: its size, its head and header columns, its axes */
    grid: { payload: undefined; result: TableGrid };
    /** the parts a row of the grid renders, in order (a window keeps some lines) */
    "row-cells-by": {
        payload: { rowIndex: number; range?: GridWindow };
        result: readonly GridCell[];
    };
}

const PART = "data-pivot-table-part";
const PATH = "data-pivot-table-path";

/** A boolean `data-*`: present (`""`) or absent. */
export const flag = (on: unknown): "" | undefined => (on ? "" : undefined);

/** A span attribute, only past one. */
const span = (n: number) => (n > 1 ? n : undefined);

/** Whether a line shows a subtotal: a group's own line (compact, or collapsed) or its subtotal. */
const subtotalLine = (line: VisibleLine) =>
    line.kind === "subtotal" || line.kind === "group";

/** A record without its `undefined` entries, frozen. */
function record(entries: PartAttributes): PartAttributes {
    const out: Record<string, string | number> = {};
    for (const key in entries) {
        const value = entries[key];
        if (value !== undefined) out[key] = value;
    }
    return freeze(out);
}

/** What the attribute readers read. */
export interface AttributesContext {
    grid(): TableGrid;
    fields(): readonly FieldInfo[];
    valueIds(): readonly string[];
    collapsed(axis: Axis, key: KeyPath): boolean;
}

/** The attribute keys' readers. */
export function attributeGetters(context: AttributesContext): {
    readonly [K in keyof AttributesGetMap]: (
        payload: AttributesGetMap[K]["payload"],
    ) => AttributesGetMap[K]["result"];
} {
    const cache = new WeakMap<object, Map<string, PartAttributes>>();
    /** A record made once per `owner` (the grid, the fields) and payload. */
    const cached = (
        owner: object,
        id: string,
        make: () => PartAttributes,
    ): PartAttributes => {
        const map = weakSlot(cache, owner, () => new Map());
        let found = map.get(id);
        if (!found) {
            found = make();
            map.set(id, found);
        }
        return found;
    };

    const headerAttributes = (
        grid: TableGrid,
        axis: Axis,
        header: HeaderCell,
        from: number,
    ) => {
        const place = headerPlace(grid, axis, header);
        const cut = Math.max(0, from - header.start);
        const rowSpan = place.rowSpan - (axis === "rows" ? cut : 0);
        const colSpan = place.colSpan - (axis === "cols" ? cut : 0);
        const group = header.kind === "group";
        const last = header.key.at(-1);
        return record({
            [PART]: "header-cell",
            role: axis === "cols" ? "columnheader" : "rowheader",
            colspan: span(colSpan),
            rowspan: span(rowSpan),
            [PATH]: header.path || undefined,
            "data-axis": axis,
            "data-level": header.level,
            "data-row-index": place.rowIndex + (axis === "rows" ? cut : 0),
            "data-col-index": place.colIndex + (axis === "cols" ? cut : 0),
            "data-value-id": header.valueId ?? undefined,
            "data-subtotal": flag(header.kind === "subtotal"),
            "data-total": flag(header.kind === "total"),
            "data-collapsed": flag(group && header.collapsed),
            "data-expanded": flag(group && !header.collapsed),
            "data-missing": flag(
                header.kind !== "total" &&
                    header.kind !== "value" &&
                    last === null,
            ),
            "data-continued": flag(cut > 0),
        });
    };

    return {
        "root-attributes": () => {
            const grid = context.grid();
            return cached(grid, "root", () =>
                record({ [PART]: "root", "data-row-layout": grid.rowLayout }),
            );
        },
        "part-attributes-by": ({ part, area, axis, side }) => {
            const grid = context.grid();
            const id = `part:${part}:${area ?? ""}:${axis ?? ""}:${side ?? ""}`;
            return cached(grid, id, () => {
                if (part === "table") {
                    return record({
                        [PART]: "table",
                        role:
                            grid.rowLayout === "compact" ? "treegrid" : "grid",
                    });
                }
                if (part === "head" || part === "body") {
                    return record({ [PART]: part, role: "rowgroup" });
                }
                if (part === "corner") {
                    const place = cornerPlace(grid);
                    return record({
                        [PART]: "corner",
                        colspan: span(place.colSpan),
                        rowspan: span(place.rowSpan),
                    });
                }
                if (part === "spacer") {
                    // it stands for lines left out: nothing an assistive technology reads
                    return record({
                        [PART]: "spacer",
                        "aria-hidden": "true",
                        "data-axis": axis,
                        "data-side": side,
                    });
                }
                return record({
                    [PART]: part,
                    // the drop indicator shows where a drag would drop, the drag preview what is
                    // dragged: the live region says both
                    "aria-hidden":
                        part === "drop-indicator" || part === "drag-preview"
                            ? "true"
                            : undefined,
                    "data-area": area,
                });
            });
        },
        "row-attributes-by": ({ rowIndex }) => {
            const grid = context.grid();
            return cached(grid, `row:${rowIndex}`, () => {
                const line = grid.rows[rowIndex - grid.headRowCount];
                if (!line) {
                    return record({
                        [PART]: "row",
                        role: "row",
                        "data-row-index": rowIndex,
                    });
                }
                const group = line.kind === "group";
                const compact = grid.rowLayout === "compact";
                return record({
                    [PART]: "row",
                    role: "row",
                    "aria-level": compact ? Math.max(line.depth, 1) : undefined,
                    "aria-expanded":
                        compact && group ? `${!line.collapsed}` : undefined,
                    [PATH]: line.path || undefined,
                    "data-axis": "rows",
                    "data-level": line.depth,
                    "data-row-index": rowIndex,
                    "data-value-id": line.valueId ?? undefined,
                    "data-subtotal": flag(subtotalLine(line)),
                    "data-total": flag(line.kind === "total"),
                    "data-collapsed": flag(group && line.collapsed),
                    "data-expanded": flag(group && !line.collapsed),
                });
            });
        },
        "header-attributes-by": ({ axis, index, from }) => {
            const grid = context.grid();
            const header = (
                axis === "cols" ? grid.colHeaders : grid.rowHeaders
            )[index];
            if (!header) return freeze({ [PART]: "header-cell" });
            return cached(grid, `header:${axis}:${index}:${from ?? 0}`, () =>
                headerAttributes(grid, axis, header, from ?? 0),
            );
        },
        "cell-attributes-by": ({ row, col }) => {
            const grid = context.grid();
            return cached(grid, `cell:${row}:${col}`, () => {
                const rowLine = grid.rows[row];
                const colLine = grid.cols[col];
                return record({
                    [PART]: "cell",
                    role: "gridcell",
                    "data-row-index": grid.headRowCount + row,
                    "data-col-index": grid.headerColCount + col,
                    "data-value-id":
                        rowLine?.valueId ?? colLine?.valueId ?? undefined,
                    "data-subtotal": flag(
                        (rowLine && subtotalLine(rowLine)) ||
                            (colLine && subtotalLine(colLine)),
                    ),
                    "data-total": flag(
                        rowLine?.kind === "total" || colLine?.kind === "total",
                    ),
                });
            });
        },
        "toggle-attributes-by": ({ axis, key }) => {
            const grid = context.grid();
            const collapsed = context.collapsed(axis, key);
            return cached(
                grid,
                `toggle:${axis}:${keyOf(key)}:${collapsed}`,
                () =>
                    record({
                        [PART]: "toggle",
                        "data-axis": axis,
                        "aria-expanded": `${!collapsed}`,
                        "data-collapsed": flag(collapsed),
                        "data-expanded": flag(!collapsed),
                        // one tab stop: the toggle is reached through its header cell
                        tabindex: -1,
                    }),
            );
        },
        "area-attributes-by": ({ area }) => {
            const grid = context.grid();
            return cached(grid, `area:${area}`, () =>
                record({ [PART]: "area", "data-area": area }),
            );
        },
        "field-attributes-by": ({ field }) => {
            const fields = context.fields();
            const info = fields.find((each) => each.name === field);
            if (!info) return undefined;
            return cached(fields, `field:${field}`, () =>
                record({
                    [PART]: "field",
                    "data-field": field,
                    "data-area": info.place,
                    "data-filtered": flag(info.filtered),
                }),
            );
        },
        "value-attributes-by": ({ valueId }) => {
            const ids = context.valueIds();
            if (!ids.includes(valueId)) return undefined;
            return cached(ids, `value:${valueId}`, () =>
                record({
                    [PART]: "value",
                    "data-area": "values",
                    "data-value-id": valueId,
                }),
            );
        },
        grid: () => context.grid(),
        "row-cells-by": ({ rowIndex, range }) =>
            rowCells(context.grid(), rowIndex, range),
    };
}
