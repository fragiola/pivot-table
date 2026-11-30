import {
    ChangeDetectionStrategy,
    Component,
    computed,
    inject,
} from "@angular/core";
import { PivotTableCell } from "@fragiola/pivot-table-angular";
import { numberFormat } from "../_kit/format";
import { LOCALE } from "./arabic";

// A cell's value in Arabic digits.
@Component({
    selector: "[tableCell]",
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `{{ text() }}`,
})
export class TableCell {
    private readonly state = inject(PivotTableCell).state;
    protected readonly text = computed(() => {
        const { value } = this.state();
        return typeof value === "number"
            ? numberFormat("integer", LOCALE).format(value)
            : "";
    });
}
