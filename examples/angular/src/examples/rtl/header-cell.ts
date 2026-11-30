import {
    ChangeDetectionStrategy,
    Component,
    computed,
    inject,
} from "@angular/core";
import {
    PIVOT_TABLE,
    PivotTableHeaderCell,
} from "@fragiola/pivot-table-angular";
import { LucideChevronRight } from "@lucide/angular";
import { arabic } from "./arabic";
import * as styles from "./styles";

// A header's label in Arabic, after its collapse toggle when it is a group: the toggle directive
// wires `aria-expanded` and the click; its name is in Arabic, "طي" (collapse) or "توسيع" (expand).
// Its indentation (`--depth`) reads its state.
@Component({
    selector: "[headerCell]",
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [PIVOT_TABLE, LucideChevronRight],
    host: { "[style]": "style()" },
    template: `
        <span [class]="styles.headerContent">
            @if (state().group) {
                <button type="button" [pivotTableGroupToggle]="state()" #t="pivotTableGroupToggle"
                    [attr.aria-label]="(t.state().collapsed ? 'توسيع ' : 'طي ') + label()" [class]="styles.toggle">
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
    protected readonly label = computed(() => {
        const state = this.state();
        return state.kind === "total"
            ? "المجموع"
            : `${arabic(state.key.at(-1) ?? null)}${state.kind === "subtotal" ? " (المجموع)" : ""}`;
    });
}
