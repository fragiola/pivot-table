import { ChangeDetectionStrategy, Component, signal } from "@angular/core";
import {
    type Announcement,
    type AreaName,
    createPivotTableModel,
    PIVOT_TABLE,
    type PivotTableDocumentJson,
} from "@fragiola/pivot-table-angular";
import {
    DragPreview,
    dragAndDrop,
} from "@fragiola/pivot-table-angular/drag-and-drop";
import { announcementText } from "../_kit/announce";
import { SALES_FIELDS } from "../_kit/fields";
import { SALES } from "../_kit/sales";
import { AreaZone } from "./area-zone";
import { FieldChip } from "./field-chip";
import * as styles from "./styles";
import { TableRow } from "./table-row";

// The whole pivot table UI, assembled from the parts: one builder where the field list's areas
// frame the table (the fields aside, the columns above it, the rows beside it, the values where
// they meet), whose fields drag between them (`dragAndDrop()`: the pointer, with a chip following
// it, or Space, the arrows and Enter on a field), each field's filter menu, each value's
// aggregator and fields, each axis' order, and a live region that says what happened in the app's
// words. The package renders none of these controls: the injection functions give their state and
// their commands.
const CONFIG: PivotTableDocumentJson = {
    version: 1,
    rows: ["region"],
    cols: ["year"],
    values: [{ id: "revenue", aggregator: "sum", fields: ["revenue"] }],
};

const FEATURES = [dragAndDrop()];

const AREAS: readonly AreaName[] = ["unused", "values", "cols", "rows"];

@Component({
    selector: "example-full-ui",
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [PIVOT_TABLE, AreaZone, DragPreview, FieldChip, TableRow],
    template: `
        <div [pivotTableRoot]="model" (announce)="announce($event)" [class]="styles.root">
            <p id="full-ui-help" [class]="styles.srOnly">
                Press Space to move a field, the arrow keys to choose its place, Enter to drop it.
            </p>
            <div [class]="styles.builder">
                <div pivotTableAreas [class]="styles.areas">
                    @for (area of areas; track area) {
                        <area-zone [area]="area" />
                    }
                </div>
                <div [class]="styles.tableCell">
                    <table pivotTableTable aria-label="Sales" [class]="styles.table">
                        <thead pivotTableHead>
                            <tr *pivotTableCols="let rowIndex" [pivotTableRow]="rowIndex" tableRow></tr>
                        </thead>
                        <tbody pivotTableBody>
                            <tr *pivotTableRows="let row" [pivotTableRow]="row.rowIndex" tableRow></tr>
                        </tbody>
                    </table>
                </div>
            </div>
            <div *pivotTableDragPreview="let drag" [class]="styles.preview">
                <field-chip [field]="drag.field" />
            </div>
            <p role="status" [class]="styles.srOnly">{{ message() }}</p>
        </div>
    `,
})
export default class FullUi {
    protected readonly styles = styles;
    protected readonly areas = AREAS;
    protected readonly model = createPivotTableModel(CONFIG, {
        records: SALES,
        fields: SALES_FIELDS,
        features: FEATURES,
    });
    protected readonly message = signal("");

    protected announce(announcement: Announcement) {
        const text = announcementText(
            announcement,
            this.model.get("pivot-table-json"),
        );
        if (text) this.message.set(text);
    }
}
