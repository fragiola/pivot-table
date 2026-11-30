import { ChangeDetectionStrategy, Component } from "@angular/core";
import {
    injectPivotTable,
    injectPivotTableState,
} from "@fragiola/pivot-table-angular";
import { SEGMENTED_CONTROL } from "#/components/ui/segmented-control";

const AXES = [
    { value: "cols", label: "Across" },
    { value: "rows", label: "Down" },
] as const;

// Where the values go: a header level of the columns, or of the rows.
@Component({
    selector: "values-axis",
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [SEGMENTED_CONTROL],
    template: `
        <div kitSegmentedControl aria-label="Values" [value]="axis()" (valueChange)="setAxis($event)">
            @for (each of axes; track each.value) {
                <button kitSegmentedControlItem [value]="each.value">
                    <span kitSegmentedControlItemText>{{ each.label }}</span>
                </button>
            }
        </div>
    `,
})
export class ValuesAxis {
    protected readonly axes = AXES;
    private readonly table = injectPivotTable();
    protected readonly axis = injectPivotTableState(
        (model) => model.get("pivot-table-json").valuesAxis,
    );

    protected setAxis(value: string | null) {
        if (value !== "rows" && value !== "cols") return;
        this.table.model().run("values.set-axis", { axis: value });
    }
}
