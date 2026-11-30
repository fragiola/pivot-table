import {
    ChangeDetectionStrategy,
    Component,
    computed,
    inject,
} from "@angular/core";
import {
    injectPivotTableState,
    PIVOT_TABLE,
    PivotTableHeaderCell,
} from "@fragiola/pivot-table-angular";
import { LucideChevronRight } from "@lucide/angular";
import { headerLabel, valueLabel } from "../_kit/fields";
import * as styles from "./styles";

/** The app's names for its own aggregator and its options. */
const LABELS: Readonly<Record<string, string>> = {
    median: "Median order",
    big: "Orders over $1,000",
};

// A header's label (the app's names for its values), after its collapse toggle when it is a group:
// the toggle directive wires `aria-expanded` and the click; the name is yours. Its indentation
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
            ? (LABELS[value.id] ?? valueLabel(value))
            : headerLabel(state, config[state.axis]);
    });
}
