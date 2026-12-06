// The one place the core says how an element is styled (the primitive contract: structural inline
// style only): a sticky head and sticky row headers over a virtual window, the spacers that stand
// for the lines a window leaves out, `touch-action: none` on a draggable field (without it a
// browser takes a touch for its own scroll and cancels the drag), and a drag's presentation (D14):
// the drop indicator's line in its area, and the drag preview's transform following the pointer.
// The engine and its features return these records for the adapters to put on their elements;
// nothing else in the core names a style, and `tests/guard.test.ts` pins this file's properties.

/** A structural inline style: the only properties the core ever sets. */
export interface StructuralStyle {
    readonly position?: "sticky" | "absolute" | "fixed";
    readonly top?: string;
    readonly left?: string;
    readonly insetBlockStart?: string;
    readonly insetInlineStart?: string;
    readonly blockSize?: string;
    readonly inlineSize?: string;
    readonly minInlineSize?: string;
    readonly transform?: string;
    readonly pointerEvents?: "none";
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

/**
 * A spacer standing for `size` pixels of lines left out along an axis. A column spacer is a cell:
 * in an auto-layout table a cell's inline size is only a hint, its minimum is what holds it.
 */
export function spacerStyle(
    axis: "rows" | "cols",
    size: number,
): StructuralStyle {
    return axis === "rows"
        ? { blockSize: px(size) }
        : { inlineSize: px(size), minInlineSize: px(size) };
}

/** A draggable element: the browser's own touch panning stays off it. */
export const DRAGGABLE_STYLE: StructuralStyle = Object.freeze({
    touchAction: "none",
});

/**
 * A drop indicator's line, inside its area (`position: absolute`, offsets from the area's inline
 * start and block start): across the inline flow of the items (`blockSize`) or along a list that
 * stacks them (`inlineSize`); both for an area with no order (it covers it).
 */
export function dropLineStyle(line: {
    readonly inlineStart: number;
    readonly blockStart: number;
    readonly blockSize?: number | undefined;
    readonly inlineSize?: number | undefined;
}): StructuralStyle {
    const style: {
        -readonly [K in keyof StructuralStyle]: StructuralStyle[K];
    } = {
        position: "absolute",
        insetInlineStart: px(line.inlineStart),
        insetBlockStart: px(line.blockStart),
    };
    if (line.blockSize !== undefined) style.blockSize = px(line.blockSize);
    if (line.inlineSize !== undefined) style.inlineSize = px(line.inlineSize);
    return style;
}

/**
 * A drag preview at a point of the viewport (its top left corner there): fixed, moved by a
 * transform (no layout), and never a hit-test target (the pointer finds what is under it).
 */
export function dragPreviewStyle(x: number, y: number): StructuralStyle {
    return {
        position: "fixed",
        top: "0px",
        left: "0px",
        transform: `translate(${px(x)}, ${px(y)})`,
        pointerEvents: "none",
    };
}
