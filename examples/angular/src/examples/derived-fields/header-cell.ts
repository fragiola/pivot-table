import {
    ChangeDetectionStrategy,
    Component,
    computed,
    inject,
} from "@angular/core";
import {
    injectPivotTableState,
    type KeyPath,
    type LineKind,
    PIVOT_TABLE,
    PivotTableHeaderCell,
} from "@fragiola/pivot-table-angular";
import { LucideChevronRight } from "@lucide/angular";
import { keyLabel, valueLabel } from "../_kit/fields";
import * as styles from "./styles";

/** A derived key's words: a bin as its range of units, a quarter as `Q2`. */
function derivedLabel(field: string | undefined, value: KeyPath[number]) {
    if (field === "size" && typeof value === "number") {
        return `${value + 1}–${value + 10} units`;
    }
    return keyLabel(field === "orderQuarter" ? "quarter" : field, value);
}

/** A header's label by the derived fields' words, or the words for a total or a subtotal. */
function derivedHeaderLabel(
    header: { key: KeyPath; kind: LineKind | "value" },
    fields: readonly string[],
) {
    if (header.kind === "total") return "Total";
    const last = derivedLabel(
        fields[header.key.length - 1],
        header.key.at(-1) ?? null,
    );
    return header.kind === "subtotal" ? `${last} total` : last;
}

// A header's label by the derived fields' words, after its collapse toggle when it is a group: the
// toggle directive wires `aria-expanded` and the click; the name is yours. Its indentation
// (`--depth`) reads its state.
@Component({
    selector: "[headerCell]",
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [PIVOT_TABLE, LucideChevronRight],
    host: { "[style]": "style()" },
    template: `
        <span [class]="styles.headerContent">
            @if (state().group) {
                <button type="button" [pivotTableGroupToggle]="state()" #t="pivotTableGroupToggle"
                    [attr.aria-label]="(t.state().collapsed ? 'Expand ' : 'Collapse ') + label()" [class]="styles.toggle">
                    <svg lucideChevronRight aria-hidden="true"></svg>
                </button>
            } @else if (state().axis === "rows") {
                <span [class]="styles.toggleSpace"></span>
            }
            {{ label() }}
        </span>
    `,
})
export class HeaderCell {
    protected readonly styles = styles;
    protected readonly state = inject(PivotTableHeaderCell).state;
    /** the same style while the depth is the same: a focus move renders no row again */
    protected readonly style = computed(
        () => styles.headerStyle(this.state()),
        { equal: (a, b) => a["--depth"] === b["--depth"] },
    );
    /** the label, a selection of the model: it changes only when the words do */
    protected readonly label = injectPivotTableState((model) => {
        const state = this.state();
        const config = model.get("pivot-table-json");
        const value = config.values.find((each) => each.id === state.valueId);
        return state.kind === "value" && value
            ? valueLabel(value)
            : derivedHeaderLabel(state, config[state.axis]);
    });
}
