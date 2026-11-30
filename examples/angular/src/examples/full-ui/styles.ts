// How the full UI example looks: one class string (or state function) per part. Colours are
// palette roles, sizes and shapes the theme's --pt-* tokens; state is read from the parts' data-*.
import type { HeaderCellState } from "@fragiola/pivot-table-angular";

/** An inline style for `[style]`: custom properties (`--depth`) included. */
type CSSProperties = Record<string, string | number>;

export const root =
    "palette-surface flex flex-col items-start gap-(--pt-gap) p-4 font-(family-name:--pt-font) text-(length:--pt-size) text-palette-contrast";

export const frame =
    "palette-raised max-w-full overflow-auto rounded-(--pt-radius) border border-(--pt-line) bg-palette-base shadow-(--pt-shadow)";

export const table = "border-collapse tabular-nums";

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

export const toolbar = "flex flex-wrap items-center gap-(--pt-gap)";

export const choice = "flex items-center gap-2";

/** The field list: the four areas side by side, wrapping. */
export const areas = "grid w-full gap-(--pt-gap) sm:grid-cols-2 lg:grid-cols-4";

export const areaPanel =
    "palette-raised flex min-w-0 flex-col gap-1 rounded-(--pt-radius) border border-(--pt-line) bg-palette-base p-2";

export const areaHeading = "flex min-h-8 items-center justify-between gap-2";

export const areaTitle =
    "m-0 text-[length:inherit] font-(--pt-header-weight) [text-transform:var(--pt-header-case)] text-palette-accent/85";

/** An area: its items wrap; while a drag points at it, it is `data-drop-target`. */
export const area =
    "relative flex min-h-10 flex-wrap content-start items-start gap-(--pt-gap) rounded-(--pt-field-radius) p-1 data-drop-target:bg-(--pt-hover-bg) data-drop-target:outline-(length:--pt-drop-width) data-drop-target:outline-dashed data-drop-target:outline-(--pt-drop)";

/** A field: a chip that drags (`data-dragging` while it does), its filter menu inside. */
export const field =
    "flex cursor-grab touch-none items-center gap-1 rounded-(--pt-field-radius) border border-(--pt-line) bg-(--pt-header-bg) py-0.5 ps-1.5 pe-0.5 outline-palette-ring select-none focus-visible:outline-(length:--pt-focus-width) focus-visible:outline-solid data-dragging:opacity-50 data-filtered:border-palette-accent";

export const grip = "size-3.5 shrink-0 text-palette-accent/85";

export const filterButton = "data-filtered:text-palette-contrast";

/** A value: its aggregator and its fields, on selects. */
export const value =
    "flex flex-wrap items-center gap-1 rounded-[min(var(--pt-field-radius),var(--pt-radius))] border border-(--pt-line) bg-(--pt-header-bg) p-1";

export const select = "w-auto min-w-28";

/**
 * Where a drag would drop: the core places the line in the gap (D14); the app gives it its
 * thickness and centres it on its offset (the unused area's indicator covers the area: no line).
 */
export const dropLine =
    "pointer-events-none absolute z-10 rounded-full data-orientation:bg-(--pt-drop) data-[orientation=vertical]:w-(--pt-drop-width) data-[orientation=vertical]:ms-[calc(var(--pt-drop-width)/-2)] data-[orientation=horizontal]:h-(--pt-drop-width) data-[orientation=horizontal]:mt-[calc(var(--pt-drop-width)/-2)]";

export const filter = "flex w-64 flex-col gap-2";

export const filterValues =
    "m-0 flex max-h-56 list-none flex-col gap-0.5 overflow-y-auto p-0";

export const filterValue = "flex items-center justify-between gap-2";

export const count = "text-palette-accent/85 tabular-nums";

export const srOnly = "sr-only";
