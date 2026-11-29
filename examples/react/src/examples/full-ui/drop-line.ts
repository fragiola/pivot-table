// Where a drag would drop, drawn as a line between an area's items. The core gives a place as data
// (the area, and the index the field would take: `data-index` on the drop indicator), never a
// geometry, so placing the line is the app's: here, before the item at that index, or after the
// last one. It reads the layout only when the index changes, never on each pointer move.

const ITEM =
    ':scope > [data-pivot-table-part="field"], :scope > [data-pivot-table-part="value"]';

/** Places `line` (absolutely, inside its area) at the gap before item `index`, or after the last. */
export function placeDropLine(line: HTMLElement | null, index: number) {
    const area = line?.parentElement;
    if (!line || !area) return;
    const items = [...area.querySelectorAll<HTMLElement>(ITEM)];
    const before = items[index];
    const last = items.at(-1);
    const gap = Number.parseFloat(getComputedStyle(area).columnGap) || 0;
    const target = before ?? last;
    const rtl = getComputedStyle(area).direction === "rtl";
    if (!target) {
        // an empty area: at its start
        line.style.left = `${rtl ? area.clientWidth - 4 : 4}px`;
        line.style.top = "4px";
        line.style.height = `${area.clientHeight - 8}px`;
        return;
    }
    // the gap on the item's leading side (before it), or on the last item's trailing side
    const leading = before !== undefined;
    const start = rtl
        ? target.offsetLeft + target.offsetWidth
        : target.offsetLeft;
    const end = rtl
        ? target.offsetLeft
        : target.offsetLeft + target.offsetWidth;
    const x = leading
        ? start + (rtl ? gap / 2 : -gap / 2)
        : end + (rtl ? -gap / 2 : gap / 2);
    line.style.left = `${x}px`;
    line.style.top = `${target.offsetTop}px`;
    line.style.height = `${target.offsetHeight}px`;
}
