// A minimal adapter for the engine's tests: it renders the table (and the field list) from the
// part attributes and `row-cells-by`, as every adapter does, into a jsdom root, and renders again
// on every model commit and view change, then calls `engine.adapter.flush()`. Text is the tests'
// own (the package has none). With `virtualization()` it renders the window and its spacers.
import type {
    AreaName,
    GridCell,
    PivotTableEngine,
    StructuralStyle,
} from "../../src/index";

type AnyEngine = PivotTableEngine;

interface Window {
    readonly rows: { start: number; end: number };
    readonly cols: { start: number; end: number };
}

const AREAS: readonly AreaName[] = ["unused", "rows", "cols", "values"];

function apply(
    element: HTMLElement,
    attributes:
        | Readonly<Record<string, string | number | undefined>>
        | undefined,
    style?: StructuralStyle,
) {
    for (const [name, value] of Object.entries(attributes ?? {})) {
        if (value !== undefined) element.setAttribute(name, String(value));
    }
    if (style) Object.assign(element.style, style);
}

/** Renders an engine's pivot table into a new root, kept in sync; returns the root and its detach. */
export function render(engine: AnyEngine) {
    const { model } = engine.adapter;
    const doc = globalThis.document;
    const root = doc.createElement("div");
    doc.body.append(root);
    let renders = 0;

    const draw = () => {
        renders++;
        const focused = doc.activeElement;
        const keep =
            focused && root.contains(focused)
                ? (focused.getAttribute("data-row-index") ?? "") +
                  ":" +
                  (focused.getAttribute("data-col-index") ?? "") +
                  ":" +
                  (focused.getAttribute("data-field") ?? "")
                : null;
        root.replaceChildren();
        for (const [name, value] of Object.entries(
            engine.get("root-attributes"),
        )) {
            if (value !== undefined) root.setAttribute(name, String(value));
        }
        const areas = doc.createElement("div");
        apply(areas, engine.get("part-attributes-by", { part: "areas" }));
        const json = model.get("pivot-table-json");
        const fields = model.get("fields");
        for (const area of AREAS) {
            const element = doc.createElement("div");
            apply(element, engine.get("area-attributes-by", { area }));
            if (area === "values") {
                for (const value of json.values) {
                    const v = doc.createElement("span");
                    apply(
                        v,
                        engine.get("value-attributes-by", {
                            valueId: value.id,
                        }),
                    );
                    v.textContent = value.id;
                    element.append(v);
                }
            } else {
                const names =
                    area === "unused"
                        ? fields
                              .filter((f) => f.place === "unused")
                              .map((f) => f.name)
                        : json[area];
                for (const name of names) {
                    const f = doc.createElement("span");
                    apply(
                        f,
                        engine.get("field-attributes-by", { field: name }),
                        engine.get("style-by", { part: "field", field: name }),
                    );
                    f.textContent = name;
                    element.append(f);
                }
            }
            areas.append(element);
        }
        root.append(areas);

        const table = doc.createElement("table");
        apply(table, engine.get("part-attributes-by", { part: "table" }));
        const grid = model.get("grid");
        const virtual = (engine.get as (key: string) => Window | undefined)(
            "virtual-window",
        );
        const range = virtual && {
            rowStart: virtual.rows.start,
            colStart: virtual.cols.start,
            colEnd: virtual.cols.end,
        };
        const cellOf = (cell: GridCell) => {
            const element = doc.createElement(
                cell.part === "cell" ? "td" : "th",
            );
            if (cell.part === "corner") {
                apply(
                    element,
                    engine.get("part-attributes-by", { part: "corner" }),
                );
            } else if (cell.part === "header-cell") {
                apply(
                    element,
                    engine.get("header-attributes-by", {
                        axis: cell.axis,
                        index: cell.index,
                        from:
                            cell.axis === "rows"
                                ? range?.rowStart
                                : range?.colStart,
                    }),
                );
                element.textContent = JSON.stringify(cell.header.key);
            } else {
                apply(
                    element,
                    engine.get("cell-attributes-by", {
                        row: cell.row,
                        col: cell.col,
                    }),
                );
            }
            return element;
        };
        const head = doc.createElement("thead");
        apply(head, engine.get("part-attributes-by", { part: "head" }));
        for (let r = 0; r < grid.headRowCount; r++) {
            const tr = doc.createElement("tr");
            apply(tr, engine.get("row-attributes-by", { rowIndex: r }));
            for (const cell of model.get("row-cells-by", {
                rowIndex: r,
                range,
            })) {
                tr.append(cellOf(cell));
            }
            head.append(tr);
        }
        const body = doc.createElement("tbody");
        apply(body, engine.get("part-attributes-by", { part: "body" }));
        const start = virtual ? virtual.rows.start : 0;
        const end = virtual ? virtual.rows.end : grid.rows.length;
        for (let line = start; line < end; line++) {
            const rowIndex = grid.headRowCount + line;
            const tr = doc.createElement("tr");
            apply(tr, engine.get("row-attributes-by", { rowIndex }));
            for (const cell of model.get("row-cells-by", {
                rowIndex,
                range,
            })) {
                tr.append(cellOf(cell));
            }
            body.append(tr);
        }
        table.append(head, body);
        root.append(table);
        if (keep) {
            const [r, c, f] = keep.split(":");
            const again = f
                ? root.querySelector<HTMLElement>(`[data-field="${f}"]`)
                : root.querySelector<HTMLElement>(
                      `[data-row-index="${r}"][data-col-index="${c}"]`,
                  );
            again?.focus();
        }
        engine.adapter.flush();
    };

    let drawing = false;
    let again = false;
    const redraw = () => {
        if (drawing) {
            again = true;
            return;
        }
        drawing = true;
        try {
            // a view change heard while drawing (a focus the draw gave back) draws once more
            for (let pass = 0; pass < 4; pass++) {
                again = false;
                draw();
                if (!again) break;
            }
        } finally {
            drawing = false;
        }
    };
    const detach = engine.adapter.attach(root);
    const offModel = model.subscribe(redraw);
    const offView = engine.adapter.subscribe(redraw);
    redraw();
    return {
        root,
        renders: () => renders,
        /** the element of a stop, by its grid position */
        at: (rowIndex: number, colIndex: number) =>
            root.querySelector<HTMLElement>(
                `[data-row-index="${rowIndex}"][data-col-index="${colIndex}"]`,
            ),
        /** the focused element's grid position */
        focused: () => {
            const element = doc.activeElement;
            return element && root.contains(element)
                ? [
                      Number(element.getAttribute("data-row-index")),
                      Number(element.getAttribute("data-col-index")),
                  ]
                : null;
        },
        /** presses a key on the focused element */
        press(key: string, init: KeyboardEventInit = {}) {
            const target = doc.activeElement ?? root;
            const event = new KeyboardEvent("keydown", {
                key,
                bubbles: true,
                cancelable: true,
                ...init,
            });
            target.dispatchEvent(event);
            return event;
        },
        destroy() {
            offModel();
            offView();
            detach();
            root.remove();
        },
    };
}
