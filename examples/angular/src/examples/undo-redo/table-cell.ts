import {
    ChangeDetectionStrategy,
    Component,
    computed,
    inject,
} from "@angular/core";
import {
    injectPivotTable,
    PivotTableCell,
} from "@fragiola/pivot-table-angular";
import { formatValue, styleOf } from "../_kit/format";

// A cell's value in its value's style: money for revenue, a whole number for a count.
@Component({
    selector: "[tableCell]",
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `{{ text() }}`,
})
export class TableCell {
    private readonly table = injectPivotTable();
    private readonly state = inject(PivotTableCell).state;
    protected readonly text = computed(() => {
        const state = this.state();
        const value = this.table
            .model()
            .get("pivot-table-json")
            .values.find((each) => each.id === state.valueId);
        return formatValue(
            state.value,
            styleOf(state.kind, value?.fields ?? []),
        );
    });
}
