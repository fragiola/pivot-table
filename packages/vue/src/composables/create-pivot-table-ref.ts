// Shaped like packages/react's (Tree's, fragiola/tree), same author and licence: in Vue the handle
// is a shallow ref, so a render that reads `current` renders again when the root attaches.
import type {
    AnyFeature,
    DefaultTypes,
    PivotTableEngine,
    PivotTableModel,
    PivotTableTypes,
} from "@fragiola/pivot-table";
import { type ShallowRef, shallowRef } from "vue";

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
 * the root's `pivot-table-ref`; `current` is the root's model and engine while it is mounted,
 * `null` otherwise (reactive: a render or a computed that reads it follows it).
 */
export interface PivotTableRef<
    T extends PivotTableTypes = DefaultTypes,
    F extends readonly AnyFeature[] = [],
> {
    readonly current: PivotTableHandle<T, F> | null;
}

const slots = new WeakMap<object, ShallowRef<PivotTableHandle | null>>();

/**
 * Creates a pivot table ref (in `setup`, a module or a test; `usePivotTableRef` is the same in a
 * component).
 *
 * ```ts
 * const table = createPivotTableRef<Types>();
 * // <PivotTable.Root :pivot-table-ref="table" :default-config="json" :records="records">
 * table.current?.model.run("groups.expand-all", { axis: "rows" });
 * ```
 */
export function createPivotTableRef<
    T extends PivotTableTypes = DefaultTypes,
    F extends readonly AnyFeature[] = [],
>(): PivotTableRef<T, F> {
    const slot = shallowRef<PivotTableHandle | null>(null);
    const ref: PivotTableRef<T, F> = Object.freeze({
        get current() {
            return slot.value as unknown as PivotTableHandle<T, F> | null;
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
    const slot = slots.get(ref);
    if (!slot) {
        throw new Error(
            "not a pivot table ref: create it with createPivotTableRef",
        );
    }
    slot.value = handle;
}
