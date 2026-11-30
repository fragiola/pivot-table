import { Directive, type Signal, signal } from "@angular/core";
import { bindPart, present } from "@fragiola/pivot-table-angular/internal";

/** What the field list shows: nothing of its own. */
export type AreasState = Record<never, never>;

const STATE: AreasState = {};

/**
 * The field list, on the app's element: `<div pivotTableAreas>` holding the areas
 * (`[pivotTableArea]`: the unused fields, the rows, the columns, the values), laid out as you like.
 */
@Directive({ selector: "[pivotTableAreas]", exportAs: "pivotTableAreas" })
export class PivotTableAreas {
    /** what the field list shows */
    readonly state: Signal<AreasState> = signal(STATE).asReadonly();

    constructor() {
        bindPart("[pivotTableAreas]", ({ engine }) => ({
            attributes: present(
                engine.get("part-attributes-by", { part: "areas" }),
            ),
        }));
    }
}
