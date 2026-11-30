// What stands for the lines a virtual window leaves out on one side (packages/react's `Spacer`): a
// row (`tr`) for row lines, a cell (`td`) for column lines, an element of the part's own (not the
// app's: React and Vue render it themselves too), sized by the core's structural style. Its
// attributes and style are kept by effects, so a scroll writes its size alone and refreshes no
// view.
import type { Axis } from "@fragiola/pivot-table";
import {
    bindAttributes,
    bindStyle,
    type PivotTableContext,
    present,
    view,
} from "@fragiola/pivot-table-angular/internal";

/** The two spacers of a list: before its first line and after its last. */
export interface Spacers {
    readonly before: HTMLElement;
    readonly after: HTMLElement;
}

/** Makes the spacers of an axis, bound to the window (call it in an injection context). */
export function createSpacers(
    context: PivotTableContext,
    document: Document,
    axis: Axis,
): Spacers {
    const make = (side: "before" | "after") => {
        const element = document.createElement(axis === "rows" ? "tr" : "td");
        const snapshot = view(context, ({ engine }) => ({
            attributes: present(
                engine.get("part-attributes-by", {
                    part: "spacer",
                    axis,
                    side,
                }),
            ),
            style: engine.get("style-by", { part: "spacer", axis, side }),
        }));
        bindAttributes(element, () => snapshot().attributes);
        bindStyle(element, () => snapshot().style);
        return element;
    };
    return { before: make("before"), after: make("after") };
}

/** Puts `node` right before `next` (or last in `parent`), moving it only when it is elsewhere. */
export function place(node: Node, parent: Node, next: Node | null): void {
    if (next === node) return;
    if (node.parentNode !== parent || node.nextSibling !== next) {
        parent.insertBefore(node, next);
    }
}
