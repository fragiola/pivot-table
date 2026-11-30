import { ChangeDetectionStrategy, Component } from "@angular/core";
import {
    injectPivotTable,
    injectPivotTableState,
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
    protected readonly layouts = LAYOUTS;
    private readonly table = injectPivotTable();
    protected readonly layout = injectPivotTableState(
        (model) => model.get("pivot-table-json").rowLayout,
    );

    protected setLayout(value: string | null) {
        if (value !== "tabular" && value !== "compact") return;
        this.table.model().run("layout.set", { rowLayout: value });
    }
}
