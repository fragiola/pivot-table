// How the keyboard example looks: one class string (or state function) per part. Colours are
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

export const layout = "flex flex-wrap items-start gap-(--pt-gap)";

export const keys =
    "palette-raised flex flex-col gap-2 rounded-(--pt-radius) border border-(--pt-line) bg-palette-base p-3";

export const keysTitle =
    "m-0 text-[length:inherit] font-(--pt-header-weight) [text-transform:var(--pt-header-case)]";

export const keyList =
    "m-0 grid grid-cols-[auto_1fr] items-center gap-x-3 gap-y-1.5";

export const keyName = "flex gap-1";

export const keyAction = "m-0 text-palette-accent/85";

export const status = "m-0 min-h-[1lh] text-palette-accent/85";
