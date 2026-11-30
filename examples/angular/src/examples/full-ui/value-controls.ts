import {
    ChangeDetectionStrategy,
    Component,
    computed,
    input,
} from "@angular/core";
import { injectValueControls } from "@fragiola/pivot-table-angular";
import { LucideX } from "@lucide/angular";
import { Button } from "#/components/atoms/clickable";
import { SELECT } from "#/components/ui/select";
import { aggregatorLabel, fieldLabel } from "../_kit/fields";
import * as styles from "./styles";

// A value's aggregator and the fields it reads, as selects, and its remove button.
@Component({
    selector: "value-controls",
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [SELECT, Button, LucideX],
    host: { class: "contents" },
    template: `
        @if (controls.state().value; as value) {
            <ng-container kitSelect [items]="aggregatorItems()" [value]="value.aggregator"
                (valueChange)="$event && controls.setAggregator($event)">
                <button kitSelectTrigger aria-label="Aggregator" [class]="styles.select">
                    <span kitSelectValue></span>
                </button>
                <kit-select-content>
                    @for (each of controls.state().aggregators; track each.id) {
                        <div kitSelectItem [value]="each.id">{{ aggregatorLabel(each.id) }}</div>
                    }
                </kit-select-content>
            </ng-container>
            <!-- one select per input, in order -->
            @for (input of inputs(); track input) {
                <ng-container kitSelect [items]="fieldItems()" [value]="value.fields[input] ?? null"
                    (valueChange)="setField(input, $event)">
                    <button kitSelectTrigger [attr.aria-label]="inputs().length > 1 ? 'Field ' + (input + 1) : 'Field'"
                        [class]="styles.select">
                        <span kitSelectValue></span>
                    </button>
                    <kit-select-content>
                        @for (each of controls.state().fields; track each.name) {
                            <div kitSelectItem [value]="each.name">{{ fieldLabel(each.name) }}</div>
                        }
                    </kit-select-content>
                </ng-container>
            }
            <button kitButton variant="icon" shape="square" size="sm" aria-label="Remove value" (click)="controls.remove()">
                <svg lucideX aria-hidden="true"></svg>
            </button>
        }
    `,
})
export class ValueControls {
    readonly valueId = input.required<string>();
    protected readonly styles = styles;
    protected readonly aggregatorLabel = aggregatorLabel;
    protected readonly fieldLabel = fieldLabel;
    protected readonly controls = injectValueControls(() => this.valueId());
    /** the indexes of the aggregator's inputs, one select each */
    protected readonly inputs = computed(() =>
        Array.from(
            { length: this.controls.state().aggregator?.inputs ?? 0 },
            (_, input) => input,
        ),
    );
    protected readonly aggregatorItems = computed(() =>
        this.controls.state().aggregators.map((each) => ({
            value: each.id,
            label: aggregatorLabel(each.id),
        })),
    );
    protected readonly fieldItems = computed(() =>
        this.controls.state().fields.map((each) => ({
            value: each.name,
            label: fieldLabel(each.name),
        })),
    );

    protected setField(input: number, next: string | null) {
        const value = this.controls.state().value;
        if (!next || !value) return;
        const fields = [...value.fields];
        fields[input] = next;
        this.controls.setFields(fields);
    }
}
