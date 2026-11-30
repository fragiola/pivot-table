import { ChangeDetectionStrategy, Component, signal } from "@angular/core";
import {
    type Announcement,
    createPivotTableModel,
    PIVOT_TABLE,
    type PivotTableDocumentJson,
} from "@fragiola/pivot-table-angular";
import { Kbd, KbdGroup } from "#/components/ui/kbd";
import { announcementText } from "../_kit/announce";
import { SALES_FIELDS } from "../_kit/fields";
import { SALES } from "../_kit/sales";
import * as styles from "./styles";
import { TableRow } from "./table-row";

// The keyboard, the package's: one tab stop for the whole table, and a roving focus over every
// header and cell. A spanned header is one stop, and leaving it keeps the row or column the focus
// came from. Groups collapse on either axis with Enter or Space on their header; in the compact
// row tree, the arrows expand, collapse and walk the tree. What changed is announced as data
// (`(announce)`), and said in the app's words in a live region.
const CONFIG: PivotTableDocumentJson = {
    version: 1,
    rows: ["region", "country"],
    cols: ["year", "quarter"],
    values: [{ id: "units", aggregator: "sum", fields: ["units"] }],
    collapsed: { rows: [], cols: [[2023], [2024]] },
};

const KEYS: readonly { keys: readonly string[]; action: string }[] = [
    { keys: ["←", "→", "↑", "↓"], action: "Move between headers and cells" },
    { keys: ["Enter"], action: "Collapse or expand a group" },
    { keys: ["→"], action: "On a row group: expand it, then go in" },
    { keys: ["←"], action: "On a row: collapse it, or go to its group" },
    { keys: ["Home", "End"], action: "First or last of the row" },
    { keys: ["Ctrl", "Home"], action: "First header of the table" },
    { keys: ["Page Down"], action: "Down a page of rows" },
];

@Component({
    selector: "example-keyboard",
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [PIVOT_TABLE, Kbd, KbdGroup, TableRow],
    template: `
        <div [pivotTableRoot]="model" (announce)="announce($event)" [class]="styles.root">
            <div [class]="styles.layout">
                <div [class]="styles.frame">
                    <table pivotTableTable aria-label="Units by region, country, year and quarter" [class]="styles.table">
                        <thead pivotTableHead>
                            <tr *pivotTableCols="let rowIndex" [pivotTableRow]="rowIndex" tableRow></tr>
                        </thead>
                        <tbody pivotTableBody>
                            <tr *pivotTableRows="let row" [pivotTableRow]="row.rowIndex" tableRow></tr>
                        </tbody>
                    </table>
                </div>
                <section aria-labelledby="keyboard-keys" [class]="styles.keys">
                    <h3 id="keyboard-keys" [class]="styles.keysTitle">Keys</h3>
                    <dl [class]="styles.keyList">
                        @for (shortcut of shortcuts; track shortcut.action) {
                            <dt [class]="styles.keyName">
                                <kbd kitKbdGroup>
                                    @for (key of shortcut.keys; track key) {
                                        <kbd kitKbd>{{ key }}</kbd>
                                    }
                                </kbd>
                            </dt>
                            <dd [class]="styles.keyAction">{{ shortcut.action }}</dd>
                        }
                    </dl>
                </section>
            </div>
            <p role="status" data-testid="announcement" [class]="styles.status">{{ message() }}</p>
        </div>
    `,
})
export default class Keyboard {
    protected readonly styles = styles;
    protected readonly shortcuts = KEYS;
    protected readonly model = createPivotTableModel(CONFIG, {
        records: SALES,
        fields: SALES_FIELDS,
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
