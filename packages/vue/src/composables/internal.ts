// The composables only the primitives and the part composables call: the snapshot every part
// renders from (packages/react's `useView` in Vue's terms).
import { type ComputedRef, computed } from "vue";
import { type PivotTableContextValue, usePivotTableContext } from "../context";
import { share } from "../utils/equal";

/**
 * @internal what a part shows: `read` of the model and the engine, read again on each change of the
 * root's store (or of a reactive value `read` reads: a prop) and kept, the same object so that Vue
 * skips the render that reads it, while nothing in it differs (a part of it that did not change
 * keeps its identity too: `share`).
 */
export function useView<S>(
    part: string,
    read: (context: PivotTableContextValue, last: S | undefined) => S,
    context = usePivotTableContext(part),
): ComputedRef<S> {
    return computed((last?: S) => {
        context.store.version();
        return share(last, read(context, last));
    });
}
