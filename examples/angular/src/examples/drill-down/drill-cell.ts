import {
    ChangeDetectionStrategy,
    Component,
    computed,
    inject,
} from "@angular/core";
import {
    injectPivotTableState,
    PivotTableCell,
} from "@fragiola/pivot-table-angular";
import { formatValue, styleOf } from "../_kit/format";
import { DRILL } from "./drill";

// A value cell on your own `td`: `[pivotTableCell]` gives its state and keeps its role, position
// and tab stop. A click or Enter opens its records; it says so with `aria-haspopup`.
@Component({
    selector: "[drillCell]",
    changeDetection: ChangeDetectionStrategy.OnPush,
    host: {
        "[attr.aria-haspopup]": "haspopup()",
        "(click)": "drill.drill(state())",
        "(keydown.enter)": "onEnter($event)",
    },
    template: `{{ text() }}`,
})
export class DrillCell {
    protected readonly state = inject(PivotTableCell).state;
    /** the values, a selection of the model: a new aggregator or field shows at once */
    private readonly values = injectPivotTableState(
        (model) => model.get("pivot-table-json").values,
    );
    protected readonly drill = inject(DRILL);
    protected readonly haspopup = computed(() =>
        this.state().count > 0 ? "dialog" : null,
    );
    protected readonly text = computed(() => {
        const state = this.state();
        const value = this.values().find((each) => each.id === state.valueId);
        return formatValue(
            state.value,
            styleOf(state.kind, value?.fields ?? []),
        );
    });

    protected onEnter(event: Event) {
        event.preventDefault();
        this.drill.drill(this.state());
    }
}
