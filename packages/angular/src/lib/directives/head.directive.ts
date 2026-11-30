import { Directive, type Signal, signal } from "@angular/core";
import { bindPart, present } from "@fragiola/pivot-table-angular/internal";

/** What the head shows: nothing of its own. */
export type HeadState = Record<never, never>;

const STATE: HeadState = {};

/**
 * The table's head, on the app's `thead`: `<thead pivotTableHead>` holding the column headers' rows
 * (`*pivotTableCols`), sticky over a virtual window (structural style, which wins over yours).
 */
@Directive({ selector: "[pivotTableHead]", exportAs: "pivotTableHead" })
export class PivotTableHead {
    /** what the head shows */
    readonly state: Signal<HeadState> = signal(STATE).asReadonly();

    constructor() {
        bindPart("[pivotTableHead]", ({ engine }) => ({
            attributes: present(
                engine.get("part-attributes-by", { part: "head" }),
            ),
            style: engine.get("style-by", { part: "head" }),
        }));
    }
}
