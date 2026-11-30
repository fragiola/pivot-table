import {
    ChangeDetectionStrategy,
    Component,
    input,
    linkedSignal,
} from "@angular/core";
import {
    injectPivotTable,
    type RowLayout as Layout,
} from "@fragiola/pivot-table-angular";
import { SEGMENTED_CONTROL } from "#/components/ui/segmented-control";

const LAYOUTS = [
    { value: "tabular", label: "Tabular" },
    { value: "compact", label: "Compact" },
] as const;

// The row layout: a column per row field, or one tree column.
@Component({
    selector: "row-layout",
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [SEGMENTED_CONTROL],
    template: `
        <div kitSegmentedControl aria-label="Row layout" [value]="layout()" (valueChange)="setLayout($event)">
            @for (each of layouts; track each.value) {
                <button kitSegmentedControlItem [value]="each.value">
                    <span kitSegmentedControlItemText>{{ each.label }}</span>
                </button>
            }
        </div>
    `,
})
export class RowLayout {
    readonly initial = input.required<Layout>();
    protected readonly layouts = LAYOUTS;
    protected readonly layout = linkedSignal(() => this.initial());
    private readonly table = injectPivotTable();

    protected setLayout(value: string | null) {
        if (value !== "tabular" && value !== "compact") return;
        if (this.table.model().run("layout.set", { rowLayout: value }).ok) {
            this.layout.set(value);
        }
    }
}
