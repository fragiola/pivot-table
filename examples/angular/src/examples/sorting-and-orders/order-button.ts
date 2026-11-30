import { ChangeDetectionStrategy, Component, input } from "@angular/core";
import { injectOrderControl } from "@fragiola/pivot-table-angular";
import {
    LucideArrowDownWideNarrow,
    LucideArrowUpNarrowWide,
} from "@lucide/angular";
import { Button } from "#/components/atoms/clickable";
import * as styles from "./styles";

// Orders the rows its way (by key, or by a value's totals): pressed while they are, and pressed
// again it turns the direction.
@Component({
    selector: "order-button",
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [Button, LucideArrowDownWideNarrow, LucideArrowUpNarrowWide],
    host: { class: "contents" },
    template: `
        @let state = order.state();
        <button kitButton variant="outline" size="sm" [attr.aria-pressed]="state.active" [class]="styles.orderButton"
            (click)="order.toggle()">
            @if (state.active) {
                @if (state.direction === "desc") {
                    <svg lucideArrowDownWideNarrow aria-hidden="true"></svg>
                } @else {
                    <svg lucideArrowUpNarrowWide aria-hidden="true"></svg>
                }
            }
            {{ label() }}{{ state.active ? (state.direction === "desc" ? ", descending" : ", ascending") : "" }}
        </button>
    `,
})
export class OrderButton {
    readonly label = input.required<string>();
    readonly valueId = input<string>();
    protected readonly styles = styles;
    protected readonly order = injectOrderControl("rows", () => ({
        valueId: this.valueId(),
    }));
}
