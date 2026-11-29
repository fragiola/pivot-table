// Shaped like Tree's (fragiola/tree, packages/react/src/hooks/create-tree-ref.ts), same author and
// licence.
import type {
    AnyFeature,
    DefaultTypes,
    PivotTableEngine,
    PivotTableModel,
    PivotTableTypes,
} from "@fragiola/pivot-table";

/** What a pivot table ref gives once its `PivotTable.Root` is mounted: its model and engine. */
export interface PivotTableHandle<
    T extends PivotTableTypes = DefaultTypes,
    F extends readonly AnyFeature[] = [],
> {
    readonly model: PivotTableModel<T, F>;
    readonly engine: PivotTableEngine<F>;
}

/**
 * Access to a `PivotTable.Root` from outside it (a toolbar, an export button, a test): pass it as
 * the root's `pivotTableRef`; `current` is the root's model and engine while it is mounted, `null`
 * otherwise.
 */
export interface PivotTableRef<
    T extends PivotTableTypes = DefaultTypes,
    F extends readonly AnyFeature[] = [],
> {
    readonly current: PivotTableHandle<T, F> | null;
}

interface RefSlot {
    handle: PivotTableHandle | null;
    readonly listeners: Set<() => void>;
}

const slots = new WeakMap<object, RefSlot>();

function slotOf(ref: object): RefSlot {
    const slot = slots.get(ref);
    if (!slot) {
        throw new Error(
            "not a pivot table ref: create it with createPivotTableRef",
        );
    }
    return slot;
}

/**
 * Creates a pivot table ref outside React (a module, a test). In a component, `usePivotTableRef`
 * keeps one and re-renders when it attaches.
 *
 * ```tsx
 * const table = createPivotTableRef<Types>();
 * <PivotTable.Root pivotTableRef={table} defaultConfig={json} records={records}>…</PivotTable.Root>;
 * table.current?.model.run("groups.expand-all", { axis: "rows" });
 * ```
 */
export function createPivotTableRef<
    T extends PivotTableTypes = DefaultTypes,
    F extends readonly AnyFeature[] = [],
>(): PivotTableRef<T, F> {
    const slot: RefSlot = { handle: null, listeners: new Set() };
    const ref: PivotTableRef<T, F> = Object.freeze({
        get current() {
            return slot.handle as unknown as PivotTableHandle<T, F> | null;
        },
    });
    slots.set(ref, slot);
    return ref;
}

/** @internal what `PivotTable.Root` calls: attaches (or, with `null`, detaches) its handle */
export function setPivotTableRef(
    ref: object,
    handle: PivotTableHandle | null,
): void {
    const slot = slotOf(ref);
    if (slot.handle === handle) return;
    slot.handle = handle;
    for (const listener of [...slot.listeners]) listener();
}

/** @internal calls `listener` when the ref attaches or detaches; returns its remover */
export function subscribePivotTableRef(
    ref: object,
    listener: () => void,
): () => void {
    const { listeners } = slotOf(ref);
    listeners.add(listener);
    return () => {
        listeners.delete(listener);
    };
}
