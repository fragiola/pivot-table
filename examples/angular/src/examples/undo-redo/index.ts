import {
    ChangeDetectionStrategy,
    Component,
    DestroyRef,
    inject,
    signal,
} from "@angular/core";
import {
    createPivotTableModel,
    PIVOT_TABLE,
    type PivotTableDocumentJson,
} from "@fragiola/pivot-table-angular";
import { LucideRedo2, LucideUndo2 } from "@lucide/angular";
import { Button } from "#/components/atoms/clickable";
import { FIELD_PARTS } from "#/components/ui/field";
import { SEGMENTED_CONTROL } from "#/components/ui/segmented-control";
import { SWITCH } from "#/components/ui/switch";
import { SALES_FIELDS } from "../_kit/fields";
import { SALES } from "../_kit/sales";
import { UndoHistory } from "../_kit/undo";
import * as styles from "./styles";
import { TableRow } from "./table-row";

// Undo and redo over the command bus, as app code (`_kit/undo.ts`): every change of the
// configuration is a step (a group collapsed, the layout, the subtotals), and undo puts the
// configuration before it back with `document.set`. The controls read the configuration from the
// model (a signal told by `model.subscribe`), so an undo moves them too. Ctrl+Z and Ctrl+Shift+Z
// work in the table.
const CONFIG: PivotTableDocumentJson = {
    version: 1,
    rows: ["category", "product"],
    cols: ["year"],
    values: [{ id: "units", aggregator: "sum", fields: ["units"] }],
};

const LAYOUTS = [
    { value: "compact", label: "Compact" },
    { value: "tabular", label: "Tabular" },
] as const;

@Component({
    selector: "example-undo-redo",
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [
        PIVOT_TABLE,
        Button,
        FIELD_PARTS,
        SEGMENTED_CONTROL,
        SWITCH,
        LucideRedo2,
        LucideUndo2,
        TableRow,
    ],
    template: `
        <div [pivotTableRoot]="model" [class]="styles.root" (keydown)="onKeyDown($event)">
            <div [class]="styles.toolbar">
                <button kitButton variant="outline" size="sm" [disabled]="!steps().canUndo" (click)="history.undo()">
                    <svg lucideUndo2 aria-hidden="true"></svg>
                    Undo
                </button>
                <button kitButton variant="outline" size="sm" [disabled]="!steps().canRedo" (click)="history.redo()">
                    <svg lucideRedo2 aria-hidden="true"></svg>
                    Redo
                </button>
                <div kitSegmentedControl aria-label="Row layout" [value]="config().rowLayout"
                    (valueChange)="setLayout($event)">
                    @for (each of layouts; track each.value) {
                        <button kitSegmentedControlItem [value]="each.value">
                            <span kitSegmentedControlItemText>{{ each.label }}</span>
                        </button>
                    }
                </div>
                <div kitFieldChoice>
                    <button kitSwitch [checked]="config().totals.subtotals"
                        (checkedChange)="model.run('totals.set', { subtotals: $event })">
                        <span kitSwitchThumb></span>
                    </button>
                    <label kitFieldLabel>Subtotals</label>
                </div>
            </div>
            <p role="status" data-testid="undo-steps" [class]="styles.status">
                @if (steps().undoSteps.length === 0) {
                    Nothing to undo.
                } @else {
                    {{ steps().undoSteps.length }} {{ steps().undoSteps.length === 1 ? "step" : "steps" }} to undo.
                }
            </p>
            <div [class]="styles.frame">
                <table pivotTableTable aria-label="Units by category, product and year" [class]="styles.table">
                    <thead pivotTableHead>
                        <tr *pivotTableCols="let rowIndex" [pivotTableRow]="rowIndex" tableRow></tr>
                    </thead>
                    <tbody pivotTableBody>
                        <tr *pivotTableRows="let row" [pivotTableRow]="row.rowIndex" tableRow></tr>
                    </tbody>
                </table>
            </div>
        </div>
    `,
})
export default class UndoRedo {
    protected readonly styles = styles;
    protected readonly layouts = LAYOUTS;
    protected readonly model = createPivotTableModel(CONFIG, {
        records: SALES,
        fields: SALES_FIELDS,
    });
    protected readonly history = new UndoHistory(this.model);
    protected readonly steps = signal(this.history.getSnapshot());
    protected readonly config = signal(this.model.get("pivot-table-json"));

    constructor() {
        const destroyRef = inject(DestroyRef);
        destroyRef.onDestroy(this.history.dispose);
        destroyRef.onDestroy(
            this.history.subscribe(() =>
                this.steps.set(this.history.getSnapshot()),
            ),
        );
        destroyRef.onDestroy(
            this.model.subscribe(() =>
                this.config.set(this.model.get("pivot-table-json")),
            ),
        );
    }

    protected setLayout(value: string | null) {
        if (value === "compact" || value === "tabular") {
            this.model.run("layout.set", { rowLayout: value });
        }
    }

    protected onKeyDown(event: KeyboardEvent) {
        if (
            !(event.ctrlKey || event.metaKey) ||
            event.key.toLowerCase() !== "z"
        ) {
            return;
        }
        event.preventDefault();
        if (event.shiftKey) this.history.redo();
        else this.history.undo();
    }
}
