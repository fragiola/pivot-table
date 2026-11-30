import {
    computed,
    Directive,
    type EmbeddedViewRef,
    effect,
    inject,
    TemplateRef,
    untracked,
    ViewContainerRef,
} from "@angular/core";
import type { AreaName } from "@fragiola/pivot-table";
import type { DragState } from "@fragiola/pivot-table/drag-and-drop";
import {
    type Attributes,
    injectContext,
    present,
    type StyleRecord,
    share,
    view,
    writeAttributes,
    writeStyle,
} from "@fragiola/pivot-table-angular/internal";

/** What the drag preview shows: the field dragged. */
export interface DragPreviewState {
    /** the field dragged */
    readonly field: string;
    /** the area it comes from */
    readonly from: AreaName;
}

/** The context of a `*pivotTableDragPreview` template: `let drag`. */
export interface DragPreviewContext {
    readonly $implicit: DragPreviewState;
}

/**
 * What follows the pointer during a pointer drag (with `dragAndDrop()`, D14), structural:
 * `<div *pivotTableDragPreview="let drag">{{ drag.field }}</div>` inside a `[pivotTableRoot]`. Its
 * element exists only while a field is dragged by pointer (a keyboard drag has none), with the
 * field as its context (`drag.field`, `drag.from`; `data-field`, `data-area`). The core places it:
 * `position: fixed` and a `transform` that keeps the point where the field was pressed under the
 * pointer, moved once an animation frame, and `pointer-events: none`. It alone hears the pointer:
 * an effect writes its transform, and a move refreshes no view (not even its own). Render it
 * outside any transformed ancestor (which `position: fixed` would follow). Hidden from assistive
 * technology (the live region announces the drag).
 */
@Directive({ selector: "ng-template[pivotTableDragPreview]" })
export class DragPreview {
    constructor() {
        const context = injectContext("*pivotTableDragPreview");
        const template = inject<TemplateRef<DragPreviewContext>>(TemplateRef);
        const container = inject(ViewContainerRef);
        const snapshot = view(context, ({ engine }) => {
            const drag = (
                engine.get as (key: string) => DragState | null | undefined
            )("drag");
            if (!drag || drag.keyboard) return null;
            return {
                attributes: present(
                    engine.get("part-attributes-by", { part: "drag-preview" }),
                ),
                state: {
                    field: drag.field,
                    from: drag.from,
                } satisfies DragPreviewState,
            };
        });
        // the root's changes and the preview's own channel (the pointer, once a frame)
        let last: StyleRecord | undefined;
        const style = computed(() => {
            const { engine, store } = context.instance();
            store.version();
            store.preview.version();
            last = share(
                last,
                engine.get("style-by", { part: "drag-preview" }),
            );
            return last;
        });
        const state = computed(() => snapshot()?.state);
        let current:
            | {
                  readonly view: EmbeddedViewRef<DragPreviewContext>;
                  readonly element: HTMLElement | undefined;
                  applied: Attributes;
                  styled: StyleRecord;
              }
            | undefined;
        // the view lives while the drag does (its context reads the field when the template does);
        // its position is written on its element, so a move refreshes no view
        effect(() => {
            const next = snapshot();
            const position = style() ?? {};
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
                        ) as HTMLElement | undefined,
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
                        position,
                    );
                }
            });
        });
    }

    static ngTemplateContextGuard(
        _directive: DragPreview,
        _context: unknown,
    ): _context is DragPreviewContext {
        return true;
    }
}
