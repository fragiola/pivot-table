// What the parts of one root read their changes from, packages/vue's `view-store.ts` in Angular's
// terms: every model commit and every view change of the engine (the tab stop, a drag, a virtual
// window) moves one version, a signal each part's computed reads. A part then reads its own slice
// and keeps its last object when nothing in it differs (`view`), so Angular refreshes only the views
// that read a part whose attributes or values changed, and an effect writes only the attributes
// that changed. The work per change is one comparison per rendered part, which a virtual window
// bounds. The model's state never enters Angular's reactivity: only the version is a signal.
import { signal } from "@angular/core";

/** The subscriptions of one root's parts. */
export interface ViewStore {
    /** a number that changes on every change: read in a computed, it runs the computed again then */
    version(): number;
    /** a change: every part reads its slice again */
    emit(): void;
    /**
     * the elements of the fields mounted now, by name: a field moved to another area has a new
     * element, which takes the focus back from the old one
     */
    readonly fields: Map<string, HTMLElement>;
    /** the field whose element had the focus when its view was destroyed (a move to another area) */
    lostField?: string | undefined;
}

/** Makes the store of one root. */
export function createViewStore(): ViewStore {
    const version = signal(0);
    return {
        version: () => version(),
        emit() {
            version.update((value) => value + 1);
        },
        fields: new Map(),
    };
}
