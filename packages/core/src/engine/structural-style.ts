// The one place the core says how an element is styled (the primitive contract: structural inline
// style only): a sticky head and sticky row headers over a virtual window, the spacers that stand
// for the lines a window leaves out, and `touch-action: none` on a draggable field (without it a
// browser takes a touch for its own scroll and cancels the drag). The engine and its features
// return these records for the adapters to put on their elements; nothing else in the core names
// a style, and `tests/guard.test.ts` pins this file's properties.

/** A structural inline style: the only properties the core ever sets. */
export interface StructuralStyle {
    readonly position?: "sticky";
    readonly insetBlockStart?: string;
    readonly insetInlineStart?: string;
    readonly blockSize?: string;
    readonly inlineSize?: string;
    readonly touchAction?: "none";
}

const px = (n: number) => `${Math.round(n * 100) / 100}px`;

/** Sticky at the block start (the head) or at an inline offset (a row header's column). */
export function stickyStyle(
    side: "block" | "inline",
    offset: number,
): StructuralStyle {
    return side === "block"
        ? { position: "sticky", insetBlockStart: px(offset) }
        : { position: "sticky", insetInlineStart: px(offset) };
}

/** A spacer standing for `size` pixels of lines left out along an axis. */
export function spacerStyle(
    axis: "rows" | "cols",
    size: number,
): StructuralStyle {
    return axis === "rows" ? { blockSize: px(size) } : { inlineSize: px(size) };
}

/** A draggable element: the browser's own touch panning stays off it. */
export const DRAGGABLE_STYLE: StructuralStyle = Object.freeze({
    touchAction: "none",
});
