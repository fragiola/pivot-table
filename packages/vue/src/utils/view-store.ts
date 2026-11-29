// What the parts of one root subscribe to, packages/react's `view-store.ts` in Vue's terms: every
// model commit and every view change of the engine (the tab stop, a drag, a virtual window) moves
// one version, a shallow ref each part's computed reads. A part then reads its own slice and keeps
// its last object when nothing in it differs (`useView`), so Vue renders only the parts whose
// attributes or values changed: a cell re-renders only when its own value or attributes do. The
// work per change is one comparison per rendered part, which a virtual window bounds. The model's
// state never enters Vue's reactivity.
import { shallowRef } from "vue";

/** The subscriptions of one root's parts. */
export interface ViewStore {
    /** a number that changes on every change: read in a computed, it re-runs it then */
    version(): number;
    /** a change: every part reads its slice again */
    emit(): void;
    /**
     * the elements of the fields mounted now, by name: a field moved to another area mounts a new
     * element, which takes the focus back from the old one
     */
    readonly fields: Map<string, HTMLElement>;
}

/** Makes the store of one root. */
export function createViewStore(): ViewStore {
    const version = shallowRef(0);
    return {
        version: () => version.value,
        emit() {
            version.value++;
        },
        fields: new Map(),
    };
}
