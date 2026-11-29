import type { PartAttributes } from "@fragiola/pivot-table";
import type * as React from "react";

/** The props a part hook gives for its element: spread them onto it. */
export interface PartProps {
    readonly [attribute: `data-${string}` | `aria-${string}`]:
        | string
        | number
        | undefined;
    readonly role?: string;
    readonly tabIndex?: number;
    readonly colSpan?: number;
    readonly rowSpan?: number;
    /** structural style only (sticky, a draggable's `touch-action`) */
    readonly style?: React.CSSProperties;
}

/** The core's attribute names React spells otherwise. */
const REACT_NAMES: Readonly<Record<string, string>> = {
    tabindex: "tabIndex",
    colspan: "colSpan",
    rowspan: "rowSpan",
};

/** A part's attributes (the core's record) as React props: ARIA, `data-*`, role, spans, tab stop. */
export function domProps(attributes: PartAttributes | undefined): PartProps {
    const props: Record<string, string | number> = {};
    for (const name in attributes) {
        const value = attributes[name];
        if (value !== undefined) props[REACT_NAMES[name] ?? name] = value;
    }
    return props;
}

/** Whether a boolean part attribute (`data-<name>`) is present. */
export const has = (attributes: PartAttributes | undefined, name: string) =>
    attributes?.[`data-${name}`] !== undefined;
