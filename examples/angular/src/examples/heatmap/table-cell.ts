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
import { formatValue } from "../_kit/format";
import { SCOPE } from "./scope";
import * as styles from "./styles";

// A cell's value over its heat. It reads the scale itself, so a change of scope (the injected
// signal) renders the cells again; a total reads none.
@Component({
    selector: "[tableCell]",
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `
        @let place = heat();
        @if (place !== null) {
            <span aria-hidden="true" [attr.data-heat]="place.toFixed(2)" [class]="styles.heat" [style.--heat]="place"></span>
            <span [class]="styles.heatValue">{{ text() }}</span>
        } @else {
            {{ text() }}
        }
    `,
})
export class TableCell {
    protected readonly styles = styles;
    private readonly table = injectPivotTable();
    private readonly scope = inject(SCOPE);
    private readonly state = inject(PivotTableCell).state;
    protected readonly text = computed(() =>
        formatValue(this.state().value, "integer"),
    );
    protected readonly heat = computed(() => {
        const state = this.state();
        if (
            state.subtotal ||
            state.total ||
            state.valueId === null ||
            typeof state.value !== "number"
        ) {
            return null;
        }
        const scope = this.scope();
        const { min, max } = this.table.model().get("value-scale-by", {
            valueId: state.valueId,
            scope,
            ...(scope === "row" && { key: [...state.rowKey] }),
            ...(scope === "col" && { key: [...state.colKey] }),
        });
        return min === null || max === null || max === min
            ? 1
            : (state.value - min) / (max - min);
    });
}
