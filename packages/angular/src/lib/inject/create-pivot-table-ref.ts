// Shaped like packages/react's (Tree's, fragiola/tree), same author and licence: in Angular the
// handle is a signal, so a template or a computed that reads `current` follows the root.
import { signal, type WritableSignal } from "@angular/core";
import type {
    AnyFeature,
    DefaultTypes,
    PivotTableEngine,
    PivotTableModel,
    PivotTableTypes,
} from "@fragiola/pivot-table";

/** What a pivot table ref gives once its `[pivotTableRoot]` is rendered: its model and engine. */
export interface PivotTableHandle<
    T extends PivotTableTypes = DefaultTypes,
    F extends readonly AnyFeature[] = [],
> {
    readonly model: PivotTableModel<T, F>;
    readonly engine: PivotTableEngine<F>;
}

/**
 * Access to a `[pivotTableRoot]` from outside it (a toolbar, an export button, a test): pass it as
 * the root's `[pivotTableRef]`; `current` is the root's model and engine while it is rendered,
 * `null` otherwise (a signal read: a template or a computed that reads it follows it).
 */
export interface PivotTableRef<
    T extends PivotTableTypes = DefaultTypes,
    F extends readonly AnyFeature[] = [],
> {
    readonly current: PivotTableHandle<T, F> | null;
}

const slots = new WeakMap<object, WritableSignal<PivotTableHandle | null>>();

/**
 * Creates a pivot table ref (in a field, a module or a test; `injectPivotTableRef` is the same in
 * an injection context).
 *
 * ```ts
 * readonly table = createPivotTableRef<Types>();
 * // <div pivotTableRoot [pivotTableRef]="table" [defaultConfig]="json" [records]="records">
 * this.table.current?.model.run("groups.expand-all", { axis: "rows" });
 * ```
 */
export function createPivotTableRef<
    T extends PivotTableTypes = DefaultTypes,
    F extends readonly AnyFeature[] = [],
>(): PivotTableRef<T, F> {
    const slot = signal<PivotTableHandle | null>(null);
    const ref: PivotTableRef<T, F> = Object.freeze({
        get current() {
            return slot() as unknown as PivotTableHandle<T, F> | null;
        },
    });
    slots.set(ref, slot);
    return ref;
}

/** @internal what `[pivotTableRoot]` calls: attaches (or, with `null`, detaches) its handle */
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
    slot.set(handle);
}
