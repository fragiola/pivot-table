// From Tree (fragiola/tree, packages/core/src/dom/owner.ts, `directionOf`), same author and licence.
// The writing direction of the table's root, read when a key is pressed (never cached: an app may
// switch `dir`). Through the root's own window, never the global one.

/** `"rtl"` when the element lays out right to left (its computed `direction`, or a `dir` above). */
export function directionOf(element: Element): "ltr" | "rtl" {
    const view = element.ownerDocument.defaultView;
    const dir = element.closest("[dir]")?.getAttribute("dir")?.toLowerCase();
    const computed = view?.getComputedStyle(element).direction;
    // jsdom computes no direction from `dir`: the closest attribute decides when the style says ltr
    return computed === "rtl" || dir === "rtl" ? "rtl" : "ltr";
}
