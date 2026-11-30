import { computed, Directive, inject, input, type Signal } from "@angular/core";
import type { AreaName } from "@fragiola/pivot-table";
import {
    beforeInputs,
    bindPart,
    has,
    PIVOT_TABLE_AREA,
    present,
} from "@fragiola/pivot-table-angular/internal";

/** What an area shows. */
export interface AreaState {
    readonly area: AreaName;
    /** a drag would drop here (with `dragAndDrop()`) */
    readonly dropTarget: boolean;
    /** it lists no field (no value, for the values area) */
    readonly empty: boolean;
}

/** What an area shows before its name is set (a binding on its element may read it first). */
const UNSET: AreaState = { area: "unused", dropTarget: false, empty: true };

/**
 * An area of the field list, on the app's element: `<div pivotTableArea="rows">`, with a
 * `*pivotTableAreaItem` template in it rendered per item (a field's name, or for the values area a
 * value's id), and the parts inside it (a drop indicator) belong to it. With `dragAndDrop()` a field
 * is dragged between the areas.
 */
@Directive({
    selector: "[pivotTableArea]",
    exportAs: "pivotTableArea",
    providers: [
        {
            provide: PIVOT_TABLE_AREA,
            useFactory: () => {
                const area = inject(PivotTableArea);
                return () => area.pivotTableArea();
            },
        },
    ],
})
export class PivotTableArea {
    /** which area: the fields on no axis, the rows, the columns, or the values */
    readonly pivotTableArea = input.required<AreaName>();

    private readonly part = bindPart(
        "[pivotTableArea]",
        ({ engine, model }) => {
            const area = this.pivotTableArea();
            return {
                attributes: present(engine.get("area-attributes-by", { area })),
                items: model.get("area-items-by", { area }),
            };
        },
    );

    /** @internal the area's items in order, the same array while they are the same */
    readonly items: Signal<readonly string[]> = computed(
        () => this.part.snapshot().items,
    );

    /** what the area shows */
    readonly state: Signal<AreaState> = computed(() =>
        beforeInputs(UNSET, () => {
            const { attributes, items } = this.part.snapshot();
            return {
                area: this.pivotTableArea(),
                dropTarget: has(attributes, "drop-target"),
                empty: items.length === 0,
            };
        }),
    );
}
