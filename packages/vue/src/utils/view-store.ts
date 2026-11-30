// What the parts of one root subscribe to, packages/react's `view-store.ts` in Vue's terms: every
// model commit and every view change of the engine (the tab stop, a drag, a virtual window) moves
// one version, a shallow ref each part's computed reads. A part then reads its own slice and keeps
// its last object when nothing in it differs (`useView`), so Vue renders only the parts whose
// attributes or values changed: a cell re-renders only when its own value or attributes do. The
// work per change is one comparison per rendered part, which a virtual window bounds. The model's
// state never enters Vue's reactivity. The engine's `"drag-preview"` view key (the pointer of a
// pointer drag, once a frame) moves a version of its own, `preview`, which only the drag preview
// reads: a pointer move reads no other part.
import { shallowRef } from "vue";

/** The subscriptions of one root's parts. */
export interface ViewStore {
    /** a number that changes on every change: read in a computed, it re-runs it then */
    version(): number;
    /** a change: every part reads its slice again */
    emit(): void;
    /** the drag preview's point (the engine's `"drag-preview"` view key) */
    readonly preview: {
        version(): number;
        emit(): void;
    };
    /**
     * the elements of the fields mounted now, by name: a field moved to another area mounts a new
     * element, which takes the focus back from the old one
     */
    readonly fields: Map<string, HTMLElement>;
}

/** Makes the store of one root. */
export function createViewStore(): ViewStore {
    const version = shallowRef(0);
    const preview = shallowRef(0);
    return {
        version: () => version.value,
        emit() {
            version.value++;
        },
        preview: {
            version: () => preview.value,
            emit() {
                preview.value++;
            },
        },
        fields: new Map(),
    };
}
