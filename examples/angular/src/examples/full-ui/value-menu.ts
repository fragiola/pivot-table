import {
    ChangeDetectionStrategy,
    Component,
    computed,
    input,
    signal,
} from "@angular/core";
import { injectValueControls } from "@fragiola/pivot-table-angular";
import { LucideChevronDown, LucideSigma, LucideTrash } from "@lucide/angular";
import { Button } from "#/components/atoms/clickable";
import { POPOVER } from "#/components/ui/popover";
import { SELECT } from "#/components/ui/select";
import { aggregatorLabel, fieldLabel, valueLabel } from "../_kit/fields";
import * as styles from "./styles";

// A value's chip: its label ("Sum of Revenue") opens a popover with its aggregator and the fields
// it reads, as selects, and its remove button.
@Component({
    selector: "value-menu",
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [
        POPOVER,
        SELECT,
        Button,
        LucideChevronDown,
        LucideSigma,
        LucideTrash,
    ],
    host: { class: "contents" },
    template: `
        @if (controls.state().value; as value) {
            <ng-container kitPopover [open]="open()" (openChange)="open.set($event.open)">
                <button type="button" kitPopoverTrigger [class]="styles.valueTrigger">
                    <svg lucideSigma aria-hidden="true"></svg>
                    <span [class]="styles.label">{{ label() }}</span>
                    <svg lucideChevronDown aria-hidden="true"></svg>
                </button>
                <kit-popover-content [class]="styles.valueMenu">
                    <h2 kitPopoverTitle [class]="styles.menuTitle">{{ label() }}</h2>
                    <div [class]="styles.valueField">
                        <span aria-hidden="true" [class]="styles.valueFieldLabel">Aggregator</span>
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
                    </div>
                    <!-- one select per input, in order -->
                    @for (input of inputs(); track input) {
                        <div [class]="styles.valueField">
                            <span aria-hidden="true" [class]="styles.valueFieldLabel">{{ fieldName(input) }}</span>
                            <ng-container kitSelect [items]="fieldItems()" [value]="value.fields[input] ?? null"
                                (valueChange)="setField(input, $event)">
                                <button kitSelectTrigger [attr.aria-label]="fieldName(input)" [class]="styles.select">
                                    <span kitSelectValue></span>
                                </button>
                                <kit-select-content>
                                    @for (each of controls.state().fields; track each.name) {
                                        <div kitSelectItem [value]="each.name">{{ fieldLabel(each.name) }}</div>
                                    }
                                </kit-select-content>
                            </ng-container>
                        </div>
                    }
                    <button kitButton variant="outline" size="sm" [class]="styles.remove" (click)="controls.remove()">
                        <svg lucideTrash aria-hidden="true"></svg>
                        Remove value
                    </button>
                </kit-popover-content>
            </ng-container>
        }
    `,
})
export class ValueMenu {
    readonly valueId = input.required<string>();
    protected readonly styles = styles;
    protected readonly aggregatorLabel = aggregatorLabel;
    protected readonly fieldLabel = fieldLabel;
    protected readonly open = signal(false);
    protected readonly controls = injectValueControls(() => this.valueId());
    protected readonly label = computed(() => {
        const value = this.controls.state().value;
        return value ? valueLabel(value) : "";
    });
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

    /** A field select's name: `Field`, or `Field 1`, `Field 2` for an aggregator of two. */
    protected fieldName(input: number) {
        return this.inputs().length > 1 ? `Field ${input + 1}` : "Field";
    }

    protected setField(input: number, next: string | null) {
        const value = this.controls.state().value;
        if (!next || !value) return;
        const fields = [...value.fields];
        fields[input] = next;
        this.controls.setFields(fields);
    }
}
