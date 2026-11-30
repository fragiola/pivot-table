import {
    ChangeDetectionStrategy,
    Component,
    computed,
    input,
} from "@angular/core";
import {
    LucideCalendar,
    LucideGripVertical,
    LucideHash,
    LucideType,
} from "@lucide/angular";
import { fieldKind, fieldLabel } from "../_kit/fields";
import * as styles from "./styles";

// A field's chip: its grip, its kind (a number, a text, a date), its label. The field in its zone
// and the chip following the pointer show the same.
@Component({
    selector: "field-chip",
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [LucideCalendar, LucideGripVertical, LucideHash, LucideType],
    host: { class: "contents" },
    template: `
        <svg lucideGripVertical aria-hidden="true" [class]="styles.grip"></svg>
        @switch (kind()) {
            @case ("number") {
                <svg lucideHash aria-hidden="true" [class]="styles.kind"></svg>
            }
            @case ("date") {
                <svg lucideCalendar aria-hidden="true" [class]="styles.kind"></svg>
            }
            @default {
                <svg lucideType aria-hidden="true" [class]="styles.kind"></svg>
            }
        }
        <span [class]="styles.label">{{ label() }}</span>
    `,
})
export class FieldChip {
    readonly field = input.required<string>();
    protected readonly styles = styles;
    protected readonly kind = computed(() => fieldKind(this.field()));
    protected readonly label = computed(() => fieldLabel(this.field()));
}
