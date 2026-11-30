import {
    ChangeDetectionStrategy,
    Component,
    input,
    linkedSignal,
} from "@angular/core";
import { type Axis, injectPivotTable } from "@fragiola/pivot-table-angular";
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
    readonly initial = input.required<Axis>();
    protected readonly axes = AXES;
    protected readonly axis = linkedSignal(() => this.initial());
    private readonly table = injectPivotTable();

    protected setAxis(value: string | null) {
        if (value !== "rows" && value !== "cols") return;
        if (this.table.model().run("values.set-axis", { axis: value }).ok) {
            this.axis.set(value);
        }
    }
}
