// The model's live state: the frozen document and the records it is computed over (D1, D2). A
// command replaces the state with a new one that shares every untouched part, so `before ===
// after` means nothing changed and each stage of the computation sees which inputs did.
import type {
    DefaultTypes,
    PivotTableDocument,
    PivotTableTypes,
} from "../document/pivot-table-types";

/** The state: the document and the records. */
export interface PivotTableState<T extends PivotTableTypes = DefaultTypes> {
    readonly document: PivotTableDocument<T>;
    readonly records: readonly T["record"][];
}

/** Where the model keeps its state; a command writes it, a refusal puts it back. */
export interface Store {
    state: PivotTableState;
}

/** `Object.freeze`, short: the minifier renames it where `Object.freeze` stays as is. */
export const freeze = Object.freeze;
