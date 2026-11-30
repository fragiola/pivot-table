// How the full UI example looks: one class string (or state function) per part. Colours are
// palette roles, sizes and shapes the theme's --pt-* tokens; state is read from the parts' data-*
// (the root's `data-dragging` while a drag is under way, an area's `data-drop-target`, a field's
// `data-dragging`, a drop indicator's `data-orientation`).
import type { AreaName, HeaderCellState } from "@fragiola/pivot-table-angular";

/** An inline style for `[style]`: custom properties (`--depth`) included. */
type CSSProperties = Record<string, string | number>;

/** The root: the builder's container (its width picks the layout), the drag's cursor. */
export const root =
    "@container group/root palette-surface p-4 font-(family-name:--pt-font) text-(length:--pt-size) text-palette-contrast data-dragging:**:cursor-grabbing";

/**
 * One frame for the zones and the table, the lines between them its background through 1px gaps.
 * Narrow, everything stacks; wider, the fields go on top and the rows sit beside the table under
 * the values; wide, the fields are a sidebar.
 */
export const builder =
    "palette-raised grid gap-px overflow-hidden rounded-(--pt-radius) border border-(--pt-line) bg-(--pt-line) shadow-(--pt-shadow) [grid-template-areas:'fields'_'values'_'cols'_'rows'_'table'] @xl:grid-cols-[minmax(10rem,max-content)_minmax(0,1fr)] @xl:[grid-template-areas:'fields_fields'_'values_cols'_'rows_table'] @3xl:grid-cols-[12.5rem_minmax(10rem,max-content)_minmax(0,1fr)] @3xl:grid-rows-[auto_1fr] @3xl:[grid-template-areas:'fields_values_cols'_'fields_rows_table']";

/** The field list holds no box of its own: its areas are the builder's cells. */
export const areas = "contents";

const GRID_AREA: Record<AreaName, string> = {
    unused: "[grid-area:fields]",
    rows: "[grid-area:rows]",
    cols: "[grid-area:cols]",
    values: "[grid-area:values]",
};

/**
 * A zone, the area's whole element: the drop target is the zone. Its inset frame (`::before`)
 * shows the drag: dashed in every zone while one is under way, solid and tinted in the target.
 */
export const zone = (area: AreaName) =>
    `${GRID_AREA[area]} group/zone relative isolate flex min-w-0 flex-col gap-2 bg-palette-base p-3 ${area === "unused" ? "" : "bg-[image:linear-gradient(var(--pt-header-bg),var(--pt-header-bg))]"} before:pointer-events-none before:absolute before:inset-1 before:-z-10 before:rounded-[calc(var(--pt-radius)*0.6)] before:border before:border-dashed before:border-transparent before:transition-[border-color,background-color] before:duration-(--pt-motion) motion-reduce:before:transition-none group-data-dragging/root:before:border-(--pt-drop)/45 data-drop-target:before:border-(length:--pt-drop-width) data-drop-target:before:border-solid data-drop-target:before:border-(--pt-drop) data-drop-target:before:bg-(--pt-drop-bg)`;

export const zoneHead = "flex min-h-7 items-center justify-between gap-2";

/** An axis' order button, in its zone's head. */
export const order = "size-7 text-palette-accent/80";

export const orderIcon = "size-4";

export const zoneTitle =
    "m-0 flex items-center gap-1.5 text-[0.75em] font-(--pt-header-weight) uppercase tracking-[0.06em] text-palette-accent/85 [&_svg]:size-3.5 [&_svg]:opacity-70";

const ITEMS: Record<AreaName, string> = {
    // a list in the sidebar, a wrapping row above it
    unused: "flex-wrap @3xl:flex-col @3xl:flex-nowrap @3xl:items-stretch",
    // a list beside the table, a wrapping row when it stacks
    rows: "flex-wrap @xl:flex-col @xl:flex-nowrap @xl:items-stretch",
    cols: "flex-wrap",
    values: "flex-wrap @xl:flex-col @xl:flex-nowrap @xl:items-stretch",
};

/** A zone's items. */
export const zoneItems = (area: AreaName) =>
    `flex flex-1 gap-(--pt-gap) ${ITEMS[area]}`;

/** An empty zone's hint, which turns to the accent while a drag points at its zone. */
export const hint =
    "flex min-h-7.5 w-full items-center justify-center rounded-[calc(var(--pt-radius)*0.6)] border border-dashed border-(--pt-line) px-3 py-1.5 text-center text-[0.85em] text-palette-accent/85 transition-colors duration-(--pt-motion) motion-reduce:transition-none group-data-dragging/root:border-transparent group-data-drop-target/zone:text-(--pt-drop)";

const chip =
    "flex h-7.5 min-w-0 items-center gap-1.5 rounded-(--pt-field-radius) border bg-palette-base text-palette-contrast";

/**
 * A field: a chip that drags. Its grab cursor, its hover; while it drags (`data-dragging`), the
 * dashed place it leaves; a filtered field's chip in the accent.
 */
export const field = `${chip} group/field border-(--pt-line) cursor-grab touch-none select-none ps-1.5 pe-0.5 outline-palette-ring transition-[border-color,background-color,opacity] duration-(--pt-motion) motion-reduce:transition-none hover:border-(--pt-drop)/60 focus-visible:outline-(length:--pt-focus-width) focus-visible:outline-offset-2 focus-visible:outline-solid data-filtered:border-(--pt-drop)/70 data-dragging:border-dashed data-dragging:border-(--pt-drop) data-dragging:bg-(--pt-drop-bg) data-dragging:text-palette-accent data-dragging:[&_svg]:opacity-40`;

export const grip =
    "size-3.5 shrink-0 text-palette-accent/50 group-hover/field:text-palette-accent";

export const kind = "size-3.5 shrink-0 text-palette-accent/70";

export const label = "min-w-0 flex-1 truncate";

export const filterButton =
    "ms-auto size-6 shrink-0 text-palette-accent/60 hover:text-palette-contrast data-filtered:text-(--pt-drop)";

export const filterIcon = "size-3.5";

/** What follows the pointer: the field's chip, lifted. */
export const preview = `${chip} palette-raised z-50 cursor-grabbing border-(--pt-drop) ps-1.5 pe-3 font-(family-name:--pt-font) text-(length:--pt-size) shadow-(--pt-lift) rotate-[-2deg] rtl:rotate-[2deg]`;

/** A value: one chip, its label opening its aggregator and fields. */
export const value = `${chip} w-full border-(--pt-line) @xl:w-auto`;

export const valueTrigger =
    "flex h-full min-w-0 flex-1 items-center gap-1.5 rounded-(--pt-field-radius) ps-2.5 pe-1.5 text-start outline-palette-ring hover:bg-(--pt-hover-bg) focus-visible:outline-(length:--pt-focus-width) focus-visible:outline-offset-2 focus-visible:outline-solid [&_svg]:size-3.5 [&_svg]:shrink-0 [&>svg:first-child]:text-(--pt-drop) [&>svg:last-child]:ms-auto [&>svg:last-child]:text-palette-accent/70 [&>svg:last-child]:transition-transform [&>svg:last-child]:duration-(--pt-motion) data-popup-open:[&>svg:last-child]:rotate-180 data-[state=open]:[&>svg:last-child]:rotate-180";

export const valueMenu = "flex w-64 flex-col gap-3";

export const menuTitle = "pe-8 text-[1.0625em]";

export const valueField = "flex flex-col gap-1";

export const valueFieldLabel =
    "text-[0.75em] font-medium uppercase tracking-[0.06em] text-palette-accent/85";

export const select = "w-full";

export const remove = "palette-danger self-start";

/**
 * Where a drag would drop: the core places the line in the gap (D14); the app gives it its
 * thickness (2px at least), its colour and rounded caps, and centres it on its offset.
 */
export const dropLine =
    "pointer-events-none absolute z-10 rounded-full bg-(--pt-drop) shadow-[0_0_0_3px_var(--pt-drop-bg)] [--line:max(var(--pt-drop-width),2px)] data-[orientation=vertical]:w-(--line) data-[orientation=vertical]:ms-[calc(var(--line)/-2)] data-[orientation=horizontal]:h-(--line) data-[orientation=horizontal]:mt-[calc(var(--line)/-2)]";

/** The table's cell of the builder: it scrolls a wide table, whose outer lines are the frame's. */
export const tableCell =
    "[grid-area:table] min-w-0 overflow-auto bg-palette-base";

export const table =
    "border-collapse tabular-nums [&_tr:first-child>*]:border-t-0 [&_tr>*:first-child]:border-s-0";

const stop =
    "outline-palette-ring focus-visible:outline-(length:--pt-focus-width) focus-visible:-outline-offset-2 focus-visible:outline-solid";

const line =
    "border-(length:--pt-grid-width) border-(--pt-line) [border-style:var(--pt-grid-style)]";

export const corner = `${line} bg-(--pt-header-bg)`;

export const header = `${stop} ${line} whitespace-nowrap bg-(--pt-header-bg) py-(--pt-cell-py) ps-[calc(var(--pt-cell-px)+var(--pt-indent)*var(--depth,0))] pe-(--pt-cell-px) text-start font-(--pt-header-weight) [text-transform:var(--pt-header-case)] data-total:bg-(--pt-total-bg)`;

/**
 * A row header's depth in the compact tree (its one header column, level 0): its indentation
 * (`--depth`) reads it. Tabular headers sit in a column per level, unindented.
 */
export const headerStyle = (state: HeaderCellState): CSSProperties =>
    ({
        "--depth":
            state.axis === "rows" && state.level === 0
                ? Math.max(state.key.length - 1, 0)
                : 0,
    }) as CSSProperties;

export const headerContent = "flex items-center gap-1";

export const toggle =
    "inline-grid size-(--pt-toggle-size) shrink-0 place-items-center rounded-(--pt-field-radius) text-palette-accent hover:bg-(--pt-hover-bg) [&_svg]:size-[0.875em] [&_svg]:transition-transform [&_svg]:duration-(--pt-motion) aria-expanded:[&_svg]:rotate-90 rtl:[&_svg]:-scale-x-100 rtl:aria-expanded:[&_svg]:-rotate-90";

/** Lines up a leaf's label with its siblings' labels, past their toggles. */
export const toggleSpace = "inline-block size-(--pt-toggle-size) shrink-0";

export const cell = `${stop} ${line} whitespace-nowrap bg-(--pt-cell-bg) px-(--pt-cell-px) py-(--pt-cell-py) text-end data-subtotal:font-medium data-total:bg-(--pt-total-bg) data-total:font-semibold`;

export const filter = "flex w-64 flex-col gap-2";

export const filterValues =
    "m-0 flex max-h-56 list-none flex-col gap-0.5 overflow-y-auto p-0";

export const filterValue = "flex items-center justify-between gap-2";

export const count = "text-palette-accent/85 tabular-nums";

export const srOnly = "sr-only";
