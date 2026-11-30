import { Directive, type Signal, signal } from "@angular/core";
import { bindPart, present } from "@fragiola/pivot-table-angular/internal";

/** What the corner shows: nothing of its own. */
export type CornerState = Record<never, never>;

const STATE: CornerState = {};

/**
 * The corner, on the app's `td`: `<td pivotTableCorner>` for the row part `*pivotTableRowCell`
 * gives as `corner`, above the row headers and before the column headers, spanning the head's rows
 * and the header columns. Its content (the row fields' labels, a toolbar) is yours. It is no stop
 * of the keyboard.
 */
@Directive({ selector: "[pivotTableCorner]", exportAs: "pivotTableCorner" })
export class PivotTableCorner {
    /** what the corner shows */
    readonly state: Signal<CornerState> = signal(STATE).asReadonly();

    constructor() {
        bindPart("[pivotTableCorner]", ({ engine }) => ({
            attributes: present(
                engine.get("part-attributes-by", { part: "corner" }),
            ),
            style: engine.get("style-by", { part: "corner" }),
        }));
    }
}
