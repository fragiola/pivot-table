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
    inlineOf,
    PIVOT_TABLE_AREA,
    present,
    type StyleRecord,
    view,
    writeAttributes,
    writeStyle,
} from "@fragiola/pivot-table-angular/internal";

/** The properties of the core's line: the ones an app sets itself on the element stay its own. */
const LINE = [
    "position",
    "insetInlineStart",
    "insetBlockStart",
    "blockSize",
    "inlineSize",
];

/** Where the drag under way would drop in the indicator's area. */
export interface DropIndicatorState {
    readonly area: AreaName;
    /** the index the field would take among the area's items */
    readonly index: number;
    /**
     * the line's own orientation: `"vertical"` across items side by side, `"horizontal"` along a
     * list that stacks them (none in the unused area, which it covers)
     */
    readonly orientation: "horizontal" | "vertical" | undefined;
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
 * `drop.index`) and the line's orientation (`data-orientation`). The core places it (D14):
 * `position: absolute` in the gap before the item the field would come before, after the last
 * item, or at the start of an empty area, from the rects measured when the drag started. Render it
 * inside its `[pivotTableArea]`, which you position (`position: relative`), and give the line its
 * thickness; a property of the line your element sets inline itself (`style`, `[style.*]`) stays
 * yours. Hidden from assistive technology (the live region announces the drag). A drag's frame
 * refreshes its view alone, and only when the place changes.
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
                    line: engine.get("style-by", {
                        part: "drop-indicator",
                        area,
                    }),
                    state: {
                        area,
                        index: Number(attributes["data-index"] ?? 0),
                        orientation: attributes["data-orientation"],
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
                  readonly element: HTMLElement | undefined;
                  /** the line's properties the app sets itself */
                  readonly own: ReadonlySet<string>;
                  applied: Attributes;
                  styled: StyleRecord;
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
                    // its element: the template's first, its bindings applied
                    const element = (created.rootNodes as Node[]).find(
                        (node) => node.nodeType === 1,
                    ) as HTMLElement | undefined;
                    created.detectChanges();
                    current = {
                        view: created,
                        element,
                        own: element ? inlineOf(element, LINE) : new Set(),
                        applied: {},
                        styled: {},
                    };
                }
                if (current.element) {
                    current.applied = writeAttributes(
                        current.element,
                        current.applied,
                        next.attributes,
                    );
                    current.styled = writeStyle(
                        current.element,
                        current.styled,
                        next.line ?? {},
                        current.own,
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
