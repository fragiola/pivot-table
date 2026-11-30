import {
    computed,
    Directive,
    type EmbeddedViewRef,
    effect,
    inject,
    input,
    TemplateRef,
    untracked,
    ViewContainerRef,
} from "@angular/core";
import type { AreaName } from "@fragiola/pivot-table";
import type { DragState } from "@fragiola/pivot-table/drag-and-drop";
import {
    type Attributes,
    injectContext,
    PIVOT_TABLE_AREA,
    present,
    view,
    writeAttributes,
} from "@fragiola/pivot-table-angular/internal";

/** Where the drag under way would drop in the indicator's area. */
export interface DropIndicatorState {
    readonly area: AreaName;
    /** the index the field would take among the area's items */
    readonly index: number;
}

/** The context of a `*pivotTableDropIndicator` template: `let drop`. */
export interface DropIndicatorContext {
    readonly $implicit: DropIndicatorState;
}

/**
 * Where the drag under way would drop in an area (with `dragAndDrop()`), structural:
 * `<div *pivotTableDropIndicator="let drop"></div>` inside a `[pivotTableArea]`, or with its area
 * anywhere in the root (`*pivotTableDropIndicator="'rows'; let drop"`). Its element exists only
 * while the drag points at a place of its area, with that place's index (`data-index`, and
 * `drop.index`). It sets no geometry: place it among the area's items yourself (its index, a CSS
 * `order`). Hidden from assistive technology (the live region announces the drag). A drag's frame
 * refreshes its view alone.
 */
@Directive({ selector: "ng-template[pivotTableDropIndicator]" })
export class DropIndicator {
    /** its area (default: the enclosing `[pivotTableArea]`'s) */
    readonly pivotTableDropIndicator = input<AreaName | "" | undefined>(
        undefined,
    );

    constructor() {
        const enclosing = inject(PIVOT_TABLE_AREA, { optional: true });
        const template = inject<TemplateRef<DropIndicatorContext>>(TemplateRef);
        const container = inject(ViewContainerRef);
        const areaOf = () => {
            const area = this.pivotTableDropIndicator() || enclosing?.();
            if (area === undefined) {
                throw new Error(
                    "*pivotTableDropIndicator needs an area: inside [pivotTableArea], or its area",
                );
            }
            return area;
        };
        const snapshot = view(
            injectContext("*pivotTableDropIndicator"),
            ({ engine }) => {
                const area = areaOf();
                const drag = (
                    engine.get as (key: string) => DragState | null | undefined
                )("drag");
                if (drag?.to?.area !== area) return null;
                const attributes = engine.get("part-attributes-by", {
                    part: "drop-indicator",
                    area,
                });
                return {
                    attributes: present(attributes),
                    state: {
                        area,
                        index: Number(attributes["data-index"] ?? 0),
                    } satisfies DropIndicatorState,
                };
            },
        );
        // the view lives while the drag points at the area; its context reads the place when the
        // template does (another place refreshes it once), its attributes are kept on its element
        const state = computed(() => snapshot()?.state);
        let current:
            | {
                  readonly view: EmbeddedViewRef<DropIndicatorContext>;
                  readonly element: Element | undefined;
                  applied: Attributes;
              }
            | undefined;
        effect(() => {
            const next = snapshot();
            untracked(() => {
                if (!next) {
                    current?.view.destroy();
                    current = undefined;
                    return;
                }
                if (!current) {
                    const created = container.createEmbeddedView(template, {
                        get $implicit() {
                            return state() ?? next.state;
                        },
                    });
                    current = {
                        view: created,
                        // its element: the template's first
                        element: (created.rootNodes as Node[]).find(
                            (node) => node.nodeType === 1,
                        ) as Element | undefined,
                        applied: {},
                    };
                }
                if (current.element) {
                    current.applied = writeAttributes(
                        current.element,
                        current.applied,
                        next.attributes,
                    );
                }
            });
        });
    }

    static ngTemplateContextGuard(
        _directive: DropIndicator,
        _context: unknown,
    ): _context is DropIndicatorContext {
        return true;
    }
}
