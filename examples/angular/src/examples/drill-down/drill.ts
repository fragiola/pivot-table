// How a cell opens its records: the example provides it, each cell injects it (React's context).
import { InjectionToken } from "@angular/core";
import type { CellState } from "@fragiola/pivot-table-angular";

/** Opens the records of a cell. */
export interface Drill {
    drill(cell: CellState): void;
}

export const DRILL = new InjectionToken<Drill>("drill");
