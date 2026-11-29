import type { VirtualWindow } from "@fragiola/pivot-table/virtualization";
import { useView } from "../hooks/internal";
import { windowOf } from "../utils/virtual-window";

/**
 * The window the enclosing `PivotTable.Root` renders when its model has `virtualization()`: the
 * row lines and column lines in view plus the overscan, and the size of the lines left out on
 * each side; `null` without the feature. `PivotTable.Rows` and `PivotTable.Row` render it already
 * (with their spacers); read it to show where the view is, or to render the lines your own way.
 *
 * ```tsx
 * const window = useVirtualWindow();
 * return <span>{window ? window.rows.end - window.rows.start : 0} rows rendered</span>;
 * ```
 */
export function useVirtualWindow(): VirtualWindow | null {
    return useView(
        "useVirtualWindow",
        "virtual-window",
        ({ engine }) => windowOf(engine) ?? null,
    );
}
