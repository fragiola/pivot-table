import type { Signal } from "@angular/core";
import type { VirtualWindow } from "@fragiola/pivot-table/virtualization";
import {
    injectContext,
    view,
    windowOf,
} from "@fragiola/pivot-table-angular/internal";

/**
 * The window the enclosing `[pivotTableRoot]` renders when its model has `virtualization()`
 * (React's `useVirtualWindow`): the row lines and column lines in view plus the overscan, and the
 * size of the lines left out on each side; `null` without the feature. `*pivotTableRows` and
 * `*pivotTableRowCell` render it already (with their spacers); read it to show where the view is,
 * or to render the lines your own way. Call it in an injection context.
 *
 * ```ts
 * readonly window = injectVirtualWindow();
 * // {{ window() ? window()!.rows.end - window()!.rows.start : 0 }} rows rendered
 * ```
 */
export function injectVirtualWindow(): Signal<VirtualWindow | null> {
    return view(
        injectContext("injectVirtualWindow"),
        ({ engine }) => windowOf(engine) ?? null,
    );
}
