import { Directive, type Signal, signal } from "@angular/core";
import { bindPart, present } from "@fragiola/pivot-table-angular/internal";

/** What the body shows: nothing of its own. */
export type BodyState = Record<never, never>;

const STATE: BodyState = {};

/** The table's body, on the app's `tbody`: `<tbody pivotTableBody>` holding `*pivotTableRows`. */
@Directive({ selector: "[pivotTableBody]", exportAs: "pivotTableBody" })
export class PivotTableBody {
    /** what the body shows */
    readonly state: Signal<BodyState> = signal(STATE).asReadonly();

    constructor() {
        bindPart("[pivotTableBody]", ({ engine }) => ({
            attributes: present(
                engine.get("part-attributes-by", { part: "body" }),
            ),
        }));
    }
}
