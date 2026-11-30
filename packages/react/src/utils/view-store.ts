// What the parts of one root subscribe to: every model commit and every view change of the engine
// (the tab stop, a drag, a virtual window) bumps the version and tells every part. A part then
// reads its own slice and keeps its snapshot when nothing in it differs (`useView`), so only the
// parts whose attributes or values changed render: a cell re-renders only when its own value or
// attributes do. The work per change is one comparison per rendered part, which a virtual window
// bounds. The engine's `"drag-preview"` view key (the pointer of a pointer drag, once a frame) has a
// channel of its own, `preview`, which only the drag preview subscribes to: a pointer move reads
// no other part.

/** A set of subscribers and the version of their changes. */
export interface ViewChannel {
    /** calls `listener` on every change; returns its removal */
    subscribe(listener: () => void): () => void;
    /** a number that changes on every change */
    version(): number;
    /** a change: every subscriber reads its slice again */
    emit(): void;
}

/** The subscriptions of one root's parts. */
export interface ViewStore extends ViewChannel {
    /** the drag preview's point (the engine's `"drag-preview"` view key) */
    readonly preview: ViewChannel;
    /**
     * the field whose element had the focus when it unmounted (a move to another area remounts
     * it): its new element takes the focus back when it mounts in the same commit
     */
    lostField?: string | undefined;
}

/** Makes the store of one root. */
export function createViewStore(): ViewStore {
    return { ...createChannel(), preview: createChannel() };
}

function createChannel(): ViewChannel {
    const listeners = new Set<() => void>();
    let version = 0;
    return {
        subscribe(listener) {
            listeners.add(listener);
            return () => {
                listeners.delete(listener);
            };
        },
        version: () => version,
        emit() {
            version++;
            for (const listener of [...listeners]) listener();
        },
    };
}
