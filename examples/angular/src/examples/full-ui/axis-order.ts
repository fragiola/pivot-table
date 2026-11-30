import {
    ChangeDetectionStrategy,
    Component,
    computed,
    input,
} from "@angular/core";
import { type Axis, injectOrderControl } from "@fragiola/pivot-table-angular";
import { LucideArrowDownAZ, LucideArrowUpZA } from "@lucide/angular";
import { Button } from "#/components/atoms/clickable";
import { AREA_LABELS } from "../_kit/fields";
import * as styles from "./styles";

// An axis' key order, A to Z or Z to A: its name says the order now, a click turns it.
@Component({
    selector: "axis-order",
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [Button, LucideArrowDownAZ, LucideArrowUpZA],
    template: `
        <button kitButton variant="icon" shape="square" size="sm" [attr.aria-label]="label()" [class]="styles.order"
            (click)="order.toggle()">
            @if (descending()) {
                <svg lucideArrowUpZA aria-hidden="true" [class]="styles.orderIcon"></svg>
            } @else {
                <svg lucideArrowDownAZ aria-hidden="true" [class]="styles.orderIcon"></svg>
            }
        </button>
    `,
})
export class AxisOrder {
    readonly axis = input.required<Axis>();
    protected readonly styles = styles;
    protected readonly order = injectOrderControl(() => this.axis());
    protected readonly descending = computed(
        () => this.order.state().direction === "desc",
    );
    protected readonly label = computed(
        () =>
            `Order ${AREA_LABELS[this.axis()].toLowerCase()} ${this.descending() ? "Z to A" : "A to Z"}`,
    );
}
