// The children functions of React's parts (`Area`, `Cols`, `Rows`, `Row`), in Angular's terms: a
// template rendered once per item, keyed, in order. A view is created when its item appears and
// destroyed when it goes; a view kept moves to its new place. Its context reads its item from the
// list by key when the template reads it, so an item that changed (a row a collapse moved) is the
// new one in the same refresh, and an item that kept its object (`shareBy`) changes nothing an
// OnPush component's input sees. (An embedded view's reads are its component's: Angular refreshes
// the component's views together, and a component per item is what refreshes alone.)
import {
    computed,
    type EmbeddedViewRef,
    effect,
    type TemplateRef,
    untracked,
    type ViewContainerRef,
} from "@angular/core";

/** What `keyedViews` renders: the items and how each one's view is made and kept. */
export interface KeyedViews<I, C> {
    readonly container: ViewContainerRef;
    readonly template: TemplateRef<C>;
    /** the items, in order (read in an effect: a new list renders again) */
    readonly items: () => readonly I[];
    /** an item's identity: its view is kept while an item of that key is listed */
    readonly keyOf: (item: I) => string;
    /** a view's context, reading its item from `item` (a getter per name the template takes) */
    readonly contextOf: (item: () => I) => C;
    /** before a view goes: the element that has the focus now */
    readonly removing?: (
        view: EmbeddedViewRef<C>,
        active: Element | null,
    ) => void;
    /** after each render, with the views in order */
    readonly rendered?: (
        views: readonly EmbeddedViewRef<C>[],
        items: readonly I[],
    ) => void;
}

/** Renders a template per item into a container, keyed (call it in an injection context). */
export function keyedViews<I, C>(options: KeyedViews<I, C>): void {
    const { container, template, keyOf, contextOf } = options;
    const views = new Map<string, EmbeddedViewRef<C>>();
    const byKey = computed(
        () => new Map(options.items().map((item) => [keyOf(item), item])),
    );
    effect(() => {
        const items = options.items();
        untracked(() => {
            const document = (container.element.nativeElement as Node)
                .ownerDocument;
            const active = document?.activeElement ?? null;
            const keys = new Set(items.map(keyOf));
            for (const [key, view] of views) {
                if (keys.has(key)) continue;
                options.removing?.(view, active);
                view.destroy();
                views.delete(key);
            }
            const ordered = items.map((item, index) => {
                const key = keyOf(item);
                let view = views.get(key);
                if (!view) {
                    // (once it is no longer listed its view is gone: the item it was made for)
                    view = container.createEmbeddedView(
                        template,
                        contextOf(() => byKey().get(key) ?? item),
                        { index },
                    );
                    views.set(key, view);
                } else if (container.get(index) !== view) {
                    container.move(view, index);
                }
                return view;
            });
            // a view moved among the others is taken out and put back, which blurs what had the
            // focus in it: it takes it back
            if (
                active?.isConnected &&
                document?.activeElement !== active &&
                "focus" in active
            ) {
                (active as HTMLElement).focus({ preventScroll: true });
            }
            options.rendered?.(ordered, items);
        });
    });
}

/**
 * The first DOM node of a view, in document order: what a node placed before the view goes before
 * (an `ng-container`'s comment comes after its content, so the first root node may not be it).
 */
export function firstNodeOf(view: EmbeddedViewRef<unknown>): Node | undefined {
    let first: Node | undefined;
    for (const node of view.rootNodes as Node[]) {
        if (
            !first ||
            node.compareDocumentPosition(first) &
                Node.DOCUMENT_POSITION_FOLLOWING
        ) {
            first = node;
        }
    }
    return first;
}
