import type { PartAttributes } from "@fragiola/pivot-table";
import type { CSSProperties } from "vue";

/**
 * The props a composable gives for its element: `v-bind` them onto it (a type, not an interface,
 * so that it is a record of attributes as Vue's own props are).
 */
export type PartProps = {
    readonly [attribute: `data-${string}` | `aria-${string}`]:
        | string
        | number
        | undefined;
    readonly role?: string;
    readonly tabindex?: number;
    readonly colspan?: number;
    readonly rowspan?: number;
    /** structural style only (sticky, a draggable's `touch-action`), the core's as Vue types it */
    readonly style?: CSSProperties;
};

/**
 * A part's attributes (the core's record) as Vue binds them: ARIA, `data-*`, role, spans, tab
 * stop, the absent ones left out (`v-bind` of an `undefined` would hide what an app's own component
 * sets).
 */
export function domProps(attributes: PartAttributes | undefined): PartProps {
    const props: Record<string, string | number> = {};
    for (const name in attributes) {
        const value = attributes[name];
        if (value !== undefined) props[name] = value;
    }
    return props;
}

/** Whether a boolean part attribute (`data-<name>`) is present. */
export const has = (
    attributes: Readonly<Record<string, unknown>> | undefined,
    name: string,
) => attributes?.[`data-${name}`] !== undefined;
