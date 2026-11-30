import {
    ChangeDetectionStrategy,
    Component,
    linkedSignal,
} from "@angular/core";
import { injectPivotTable } from "@fragiola/pivot-table-angular";
import { LucideChevronsDownUp, LucideChevronsUpDown } from "@lucide/angular";
import { Button } from "#/components/atoms/clickable";
import { FieldChoiceRoot, FieldLabel } from "#/components/ui/field";
import { SWITCH } from "#/components/ui/switch";
import * as styles from "./styles";

const TOTALS = [
    { key: "subtotals", label: "Subtotals" },
    { key: "rows", label: "Total row" },
    { key: "cols", label: "Total column" },
] as const;

type TotalKey = (typeof TOTALS)[number]["key"];

// The totals' switches and the collapse buttons.
@Component({
    selector: "table-controls",
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [
        Button,
        FieldChoiceRoot,
        FieldLabel,
        SWITCH,
        LucideChevronsDownUp,
        LucideChevronsUpDown,
    ],
    template: `
        <div [class]="styles.toolbar">
            @for (each of totalsList; track each.key) {
                <div kitFieldChoice>
                    <button kitSwitch [checked]="totals()[each.key]" (checkedChange)="set(each.key, $event)">
                        <span kitSwitchThumb></span>
                    </button>
                    <label kitFieldLabel>{{ each.label }}</label>
                </div>
            }
            <button kitButton variant="ghost" size="sm" (click)="collapseAll()">
                <svg lucideChevronsDownUp aria-hidden="true"></svg>
                Collapse all
            </button>
            <button kitButton variant="ghost" size="sm" (click)="expandAll()">
                <svg lucideChevronsUpDown aria-hidden="true"></svg>
                Expand all
            </button>
        </div>
    `,
})
export class TableControls {
    protected readonly styles = styles;
    protected readonly totalsList = TOTALS;
    private readonly table = injectPivotTable();
    /** the switches' state: the model's totals, then what each `totals.set` returned */
    protected readonly totals = linkedSignal<Record<TotalKey, boolean>>(() => {
        const { subtotals, rows, cols } = this.table
            .model()
            .get("pivot-table-json").totals;
        return { subtotals, rows, cols };
    });

    protected set(key: TotalKey, on: boolean) {
        const result = this.table.model().run("totals.set", { [key]: on });
        if (result.ok) this.totals.set(result.value);
    }

    protected collapseAll() {
        const model = this.table.model();
        model.run("groups.collapse-all", { axis: "rows" });
        model.run("groups.collapse-all", { axis: "cols" });
    }

    protected expandAll() {
        const model = this.table.model();
        model.run("groups.expand-all", { axis: "rows" });
        model.run("groups.expand-all", { axis: "cols" });
    }
}
