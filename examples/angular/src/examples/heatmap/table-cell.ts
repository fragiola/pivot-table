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
    private readonly scope = inject(SCOPE);
    private readonly state = inject(PivotTableCell).state;
    /** the scale, a selection of the model: a change of it renders the cell again; a total's none */
    private readonly scale = injectPivotTableState((model) => {
        const state = this.state();
        if (state.subtotal || state.total || state.valueId === null) {
            return null;
        }
        const scope = this.scope();
        return model.get("value-scale-by", {
            valueId: state.valueId,
            scope,
            ...(scope === "row" && { key: [...state.rowKey] }),
            ...(scope === "col" && { key: [...state.colKey] }),
        });
    });
    protected readonly text = computed(() =>
        formatValue(this.state().value, "integer"),
    );
    protected readonly heat = computed(() => {
        const { value } = this.state();
        const scale = this.scale();
        if (!scale || typeof value !== "number") return null;
        const { min, max } = scale;
        return min === null || max === null || max === min
            ? 1
            : (value - min) / (max - min);
    });
}
