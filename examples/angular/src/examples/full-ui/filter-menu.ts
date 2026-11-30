import {
    ChangeDetectionStrategy,
    Component,
    computed,
    input,
    signal,
} from "@angular/core";
import { injectFieldFilter, type Scalar } from "@fragiola/pivot-table-angular";
import { LucideFunnel } from "@lucide/angular";
import { Button } from "#/components/atoms/clickable";
import { Input } from "#/components/atoms/fields";
import { CHECKBOX } from "#/components/ui/checkbox";
import { FIELD_PARTS } from "#/components/ui/field";
import { POPOVER } from "#/components/ui/popover";
import { fieldLabel, keyLabel } from "../_kit/fields";
import { numberFormat } from "../_kit/format";
import * as styles from "./styles";

// A field's filter menu: its values with their counts, kept or left out, a search, "only". The
// controls are Fragiola UI, wired by `injectFieldFilter`, which gives their state and commands.
@Component({
    selector: "filter-menu",
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [POPOVER, Button, Input, CHECKBOX, FIELD_PARTS, LucideFunnel],
    template: `
        <ng-container kitPopover [open]="open()" (openChange)="open.set($event.open)">
            <button kitButton kitPopoverTrigger variant="icon" shape="square" size="xs"
                [attr.aria-label]="'Filter ' + label()" [attr.data-filtered]="filter.state().filtered ? '' : null"
                [class]="styles.filterButton">
                <svg lucideFunnel aria-hidden="true" [class]="styles.filterIcon"></svg>
            </button>
            <kit-popover-content [class]="styles.filter">
                <h2 kitPopoverTitle>{{ label() }}</h2>
                <input kitInput [attr.aria-label]="'Search ' + label()" placeholder="Search"
                    [value]="filter.state().search" (valueChange)="filter.setSearch($event)" />
                <ul [class]="styles.filterValues">
                    @for (each of filter.state().values; track each.value) {
                        <li [class]="styles.filterValue">
                            <div kitFieldChoice>
                                <button kitCheckbox [checked]="each.included" (checkedChange)="filter.toggle(each.value)">
                                    <span kitCheckboxIndicator></span>
                                </button>
                                <label kitFieldLabel>
                                    {{ name(each.value) }}
                                    <span [class]="styles.count">{{ count(each.count) }}</span>
                                </label>
                            </div>
                            <button kitButton variant="ghost" size="xs" [attr.aria-label]="'Only ' + name(each.value)"
                                (click)="filter.only(each.value)">Only</button>
                        </li>
                    }
                </ul>
                <button kitButton variant="outline" size="sm" [disabled]="!filter.state().filtered" (click)="filter.clear()">
                    Show every {{ label().toLowerCase() }}
                </button>
            </kit-popover-content>
        </ng-container>
    `,
})
export class FilterMenu {
    readonly field = input.required<string>();
    protected readonly styles = styles;
    protected readonly open = signal(false);
    protected readonly filter = injectFieldFilter(() => this.field());
    protected readonly label = computed(() => fieldLabel(this.field()));

    protected name(value: Scalar) {
        return keyLabel(this.field(), value);
    }

    protected count(count: number) {
        return numberFormat("integer").format(count);
    }
}
