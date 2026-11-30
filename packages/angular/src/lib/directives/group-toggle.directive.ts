import { Directive, input, type Signal } from "@angular/core";
import {
    bindAttributes,
    injectContext,
    injectHost,
} from "@fragiola/pivot-table-angular/internal";
import {
    type GroupToggleState,
    groupToggleView,
    type ToggleGroup,
} from "../inject/inject-group-toggle";

/**
 * A group header's collapse toggle, on the app's button inside its `[pivotTableHeaderCell]`:
 * `<button [pivotTableGroupToggle]="header.state()" aria-label="…">` (React's `useGroupToggle` on
 * an element; its name and icon are yours). It keeps `aria-expanded`, its part attributes and
 * `tabindex` -1 on the button (one tab stop for the table: Enter or Space on the header toggles
 * it too), and a click runs `group.toggle`. `#t="pivotTableGroupToggle"` gives its `state()`.
 */
@Directive({
    selector: "[pivotTableGroupToggle]",
    exportAs: "pivotTableGroupToggle",
    host: { "(click)": "toggle()" },
})
export class PivotTableGroupToggle {
    /** the group: a header's axis and key (its `HeaderCellState`) */
    readonly pivotTableGroupToggle = input.required<ToggleGroup>();

    private readonly part = groupToggleView(
        injectContext("[pivotTableGroupToggle]"),
        () => this.pivotTableGroupToggle(),
    );

    /** what the toggle shows */
    readonly state: Signal<GroupToggleState> = this.part.state;

    /** collapses or expands the group (`group.toggle`) */
    readonly toggle: () => void = this.part.toggle;

    constructor() {
        bindAttributes(injectHost(), this.part.props);
    }
}
