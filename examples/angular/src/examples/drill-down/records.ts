import {
    ChangeDetectionStrategy,
    Component,
    computed,
    input,
} from "@angular/core";
import type {
    CellState,
    KeyPath,
    PivotTableModel,
} from "@fragiola/pivot-table-angular";
import { Button } from "#/components/atoms/clickable";
import { DIALOG } from "#/components/ui/dialog";
import { keyLabel } from "../_kit/fields";
import { formatDate, formatValue } from "../_kit/format";
import type { Sale } from "../_kit/sales";
import * as styles from "./styles";

/** How many records the dialog lists. */
const SHOWN = 100;

/** A key's words: its parts' labels, or "every …" for a total. */
function keyWords(key: KeyPath, fields: readonly string[], every: string) {
    return key.length === 0
        ? every
        : key.map((part, level) => keyLabel(fields[level], part)).join(", ");
}

// The dialog's content: which cell, how many sales, and the first of them.
@Component({
    selector: "drill-records",
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [DIALOG, Button],
    host: { class: "contents" },
    template: `
        <div kitDialogHeader>
            <h2 kitDialogTitle>{{ title() }}</h2>
            <p kitDialogDescription>
                {{ formatValue(records().length, "integer") }} sales, {{ formatValue(cell().value, "currency") }} in all.
            </p>
        </div>
        <div kitDialogBody>
            <div [class]="styles.recordsFrame">
                <table [class]="styles.records">
                    <thead>
                        <tr>
                            <th [class]="styles.recordsHead">Date</th>
                            <th [class]="styles.recordsHead">Country</th>
                            <th [class]="styles.recordsHead">Product</th>
                            <th [class]="styles.recordsHead">Units</th>
                            <th [class]="styles.recordsHead">Revenue</th>
                        </tr>
                    </thead>
                    <tbody>
                        <!-- the records have no id: their index is their key -->
                        @for (sale of records().slice(0, shown); track $index) {
                            <tr>
                                <td [class]="styles.recordsCell">{{ formatDate(sale.date) }}</td>
                                <td [class]="styles.recordsCell">{{ sale.country }}</td>
                                <td [class]="styles.recordsCell">{{ sale.product }}</td>
                                <td [class]="styles.recordsNumber">{{ formatValue(sale.units, "integer") }}</td>
                                <td [class]="styles.recordsNumber">{{ formatValue(sale.revenue, "currency") }}</td>
                            </tr>
                        }
                    </tbody>
                </table>
            </div>
            @if (records().length > shown) {
                <p [class]="styles.more">The first {{ shown }} of {{ formatValue(records().length, "integer") }}.</p>
            }
        </div>
        <div kitDialogFooter>
            <button kitButton variant="outline" kitDialogClose>Close</button>
        </div>
    `,
})
export class Records {
    readonly model = input.required<PivotTableModel>();
    readonly cell = input.required<CellState>();
    protected readonly styles = styles;
    protected readonly shown = SHOWN;
    protected readonly formatValue = formatValue;
    protected readonly formatDate = formatDate;
    protected readonly records = computed(
        () =>
            this.model().get("cell-records-by", {
                rowKey: this.cell().rowKey,
                colKey: this.cell().colKey,
            }) as readonly Sale[],
    );
    protected readonly title = computed(() => {
        const config = this.model().get("pivot-table-json");
        return `${keyWords(this.cell().rowKey, config.rows, "Every category")} · ${keyWords(this.cell().colKey, config.cols, "every year")}`;
    });
}
