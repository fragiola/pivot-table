// From packages/react/src/utils/virtual-window.ts.
// The virtual window, read by key: the root's parts render it when the model has
// `virtualization()` (`@fragiola/pivot-table/virtualization`), and the whole table without it. No
// code of the feature is imported here, only its key and its type.
import type { GridWindow, PivotTableEngine } from "@fragiola/pivot-table";
import type { VirtualWindow } from "@fragiola/pivot-table/virtualization";

/** The engine's virtual window: undefined without `virtualization()`. */
export const windowOf = (engine: PivotTableEngine): VirtualWindow | undefined =>
    (engine.get as (key: string) => VirtualWindow | undefined)(
        "virtual-window",
    );

/** The lines a window keeps, as `row-cells-by` takes them. */
export const rangeOf = (
    window: VirtualWindow | undefined,
): GridWindow | undefined =>
    window && {
        rowStart: window.rows.start,
        colStart: window.cols.start,
        colEnd: window.cols.end,
    };
