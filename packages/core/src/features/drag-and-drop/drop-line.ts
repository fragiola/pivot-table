// Where a drop indicator's line goes (D14), worked out from the rects the drag measured at its
// start, never from the layout now: in the gap before the item the field would come before, after
// the last item, or at the start of an empty area. Offsets are from the area's inline start (its
// right side in RTL) and block start, so the line stays put when the page scrolls. Items side by
// side get a vertical line across their row; a list that stacks them one per line, a horizontal
// line along it. The unused area has no order: its line covers it.
import type { AreaName } from "../../attributes/part-attributes";

/** A measured rect (viewport pixels), with what it stands for. */
export interface Rect {
    readonly area: AreaName;
    /** an item's field or value id; none for an area */
    readonly item?: string | undefined;
    readonly top: number;
    readonly bottom: number;
    readonly left: number;
    readonly right: number;
}

/** A line in its area: offsets and a length, in pixels, and which way it runs. */
export interface DropLine {
    readonly inlineStart: number;
    readonly blockStart: number;
    readonly blockSize?: number | undefined;
    readonly inlineSize?: number | undefined;
    /** the line's own orientation (none: the unused area, covered whole) */
    readonly orientation?: "horizontal" | "vertical" | undefined;
}

/** Whether two rects share a line of an inline flow (their block spans overlap). */
const sameLine = (a: Rect, b: Rect) => a.top < b.bottom && b.top < a.bottom;

/**
 * The line of the place at `index` in an area: `items` are the area's items in order, the dragged
 * field's among them (it keeps its room while dragged); `index` counts the others.
 */
export function dropLine(
    area: Rect,
    items: readonly Rect[],
    dragged: string,
    index: number,
    rtl: boolean,
): DropLine {
    const width = area.right - area.left;
    const height = area.bottom - area.top;
    if (area.area === "unused") {
        return {
            inlineStart: 0,
            blockStart: 0,
            inlineSize: width,
            blockSize: height,
        };
    }
    const others = items.filter((item) => item.item !== dragged);
    const last = others.at(-1);
    if (!last) {
        return {
            inlineStart: 0,
            blockStart: 0,
            blockSize: height,
            orientation: "vertical",
        };
    }
    // a rect's inline-start and inline-end edges, from the area's inline start
    const start = (r: Rect) =>
        rtl ? area.right - r.right : r.left - area.left;
    const end = (r: Rect) => (rtl ? area.right - r.left : r.right - area.left);
    const target = others[index];
    const before = target && items[items.indexOf(target) - 1];
    const stacked =
        others.length > 1 &&
        others.every((r, i) => i === 0 || !sameLine(others[i - 1] as Rect, r));
    if (stacked) {
        const at = target ?? last;
        const y = !target
            ? last.bottom
            : before
              ? (before.bottom + target.top) / 2
              : target.top;
        return {
            inlineStart: start(at),
            blockStart: y - area.top,
            inlineSize: at.right - at.left,
            orientation: "horizontal",
        };
    }
    const at = target ?? last;
    const x = !target
        ? end(last)
        : before && sameLine(before, target)
          ? (end(before) + start(target)) / 2
          : start(target);
    return {
        inlineStart: x,
        blockStart: at.top - area.top,
        blockSize: at.bottom - at.top,
        orientation: "vertical",
    };
}
