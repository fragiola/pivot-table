// How a cell opens its records: the example provides it, each cell injects it (React's context).
import type { CellState } from "@fragiola/pivot-table-vue";
import type { InjectionKey } from "vue";

/** Opens the records of a cell. */
export const DRILL: InjectionKey<(cell: CellState) => void> = Symbol("drill");
