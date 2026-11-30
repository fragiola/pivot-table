import {
    afterNextRender,
    Directive,
    Injector,
    inject,
    TemplateRef,
    ViewContainerRef,
} from "@angular/core";
import { injectContext } from "@fragiola/pivot-table-angular/internal";
import { keyedViews } from "../utils/keyed-views";
import { PivotTableArea } from "./area.directive";

/** The context of a `*pivotTableAreaItem` template: `let item` (or `let-item`). */
export interface AreaItemContext {
    /** a field's name, or in the values area a value's id */
    readonly $implicit: string;
    readonly item: string;
}

/**
 * The children function of an area (React's `Area` children): a template inside a
 * `[pivotTableArea]`, rendered for each of its items, in order, keyed by the item:
 *
 * ```html
 * <div pivotTableArea="rows">
 *     <button *pivotTableAreaItem="let field" [pivotTableField]="field">{{ label(field) }}</button>
 * </div>
 * ```
 *
 * An item's view is created once, when the item appears, and kept while it stays (moved within the
 * area by an order change): another item's change refreshes none of it. A field moved to another
 * area with the focus on it (a keyboard drop) takes the focus back in its new place.
 */
@Directive({ selector: "ng-template[pivotTableAreaItem]" })
export class PivotTableAreaItem {
    constructor() {
        const area = inject(PivotTableArea);
        const context = injectContext("*pivotTableAreaItem");
        const injector = inject(Injector);
        keyedViews<string, AreaItemContext>({
            container: inject(ViewContainerRef),
            template: inject<TemplateRef<AreaItemContext>>(TemplateRef),
            items: area.items,
            keyOf: (item) => item,
            contextOf: (item) => ({
                get $implicit() {
                    return item();
                },
                get item() {
                    return item();
                },
            }),
            removing: (view, active) => {
                const field = active?.closest(
                    '[data-pivot-table-part="field"]',
                );
                if (
                    !field ||
                    !view.rootNodes.some((node: Node) => node.contains(field))
                ) {
                    return;
                }
                const { store } = context.instance();
                const name = field.getAttribute("data-field") ?? "";
                store.lostField = name;
                afterNextRender(
                    () => {
                        if (store.lostField !== name) return;
                        store.lostField = undefined;
                        store.fields.get(name)?.focus();
                    },
                    { injector },
                );
            },
        });
    }

    static ngTemplateContextGuard(
        _directive: PivotTableAreaItem,
        _context: unknown,
    ): _context is AreaItemContext {
        return true;
    }
}
