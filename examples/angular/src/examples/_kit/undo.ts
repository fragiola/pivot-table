// Undo and redo for a pivot table, as app code: the package ships none, so what counts as a step
// is the app's (here: every change of the configuration). The model replaces its whole document
// with `document.set`, so undo puts the document before a step back, and its untouched parts keep
// their computation. Copy this file and change it freely.
import type {
    CommandEvent,
    PivotTableDocument,
    PivotTableDocumentJson,
    PivotTableModel,
} from "@fragiola/pivot-table-angular";

/** What an {@link UndoHistory} shows: the same object until something changes. */
export interface UndoSnapshot {
    readonly canUndo: boolean;
    readonly canRedo: boolean;
    /** the commands undo goes back through, the next one last */
    readonly undoSteps: readonly string[];
}

interface Step {
    readonly command: string;
    readonly document: PivotTableDocument;
}

/** The history's own `document.set`s: the history never records them. */
const OWN = Object.freeze({ source: "undo-history" });

/**
 * The history of a model's configuration: each commit that changes the document keeps the
 * document before it. Records stay out of it (a `records.set` is new data, not a step).
 *
 * ```ts
 * const history = new UndoHistory(model);
 * history.undo();
 * ```
 */
export class UndoHistory {
    private readonly model: PivotTableModel;
    private undoBuffer: Step[] = [];
    private redoBuffer: Step[] = [];
    private readonly listeners = new Set<() => void>();
    private snapshot: UndoSnapshot;
    /** stops listening to the model */
    readonly dispose: () => void;

    constructor(model: PivotTableModel) {
        this.model = model;
        this.dispose = model.subscribe(this.onCommit);
        this.snapshot = this.createSnapshot();
    }

    undo() {
        this.swap(this.undoBuffer, this.redoBuffer);
    }

    redo() {
        this.swap(this.redoBuffer, this.undoBuffer);
    }

    /** The current state, the same object until it changes (bound, for `useSyncExternalStore`). */
    getSnapshot = (): UndoSnapshot => this.snapshot;

    /** Calls `listener` whenever the snapshot changes; returns its remover (bound). */
    subscribe = (listener: () => void): (() => void) => {
        this.listeners.add(listener);
        return () => {
            this.listeners.delete(listener);
        };
    };

    private readonly onCommit = (event: CommandEvent) => {
        // a step of a continuous gesture, the history's own step, or a change of the data only
        if (
            event.transient ||
            event.meta === OWN ||
            event.before.document === event.after.document
        ) {
            return;
        }
        this.undoBuffer.push({
            command: event.command,
            document: event.before.document,
        });
        this.redoBuffer = [];
        this.changed();
    };

    private swap(from: Step[], to: Step[]) {
        const step = from.pop();
        if (!step) return;
        to.push({
            command: step.command,
            document: this.model.get("pivot-table-json"),
        });
        // the model's document is the JSON it loaded, read-only: `document.set` takes it back
        this.model.run(
            "document.set",
            { document: step.document as PivotTableDocumentJson },
            { meta: OWN },
        );
        this.changed();
    }

    private changed() {
        this.snapshot = this.createSnapshot();
        for (const listener of [...this.listeners]) listener();
    }

    private createSnapshot(): UndoSnapshot {
        return {
            canUndo: this.undoBuffer.length > 0,
            canRedo: this.redoBuffer.length > 0,
            undoSteps: this.undoBuffer.map((step) => step.command),
        };
    }
}
