import {
    afterRenderEffect,
    ChangeDetectionStrategy,
    Component,
    computed,
    Directive,
    ElementRef,
    inject,
    input,
} from "@angular/core";
import {
    type AreaName,
    type Axis,
    PIVOT_TABLE,
} from "@fragiola/pivot-table-angular";
import { DropIndicator } from "@fragiola/pivot-table-angular/drag-and-drop";
import { LucideGripVertical } from "@lucide/angular";
import { AREA_LABELS, fieldLabel } from "../_kit/fields";
import { AxisOrder } from "./axis-order";
import { placeDropLine } from "./drop-line";
import { FilterMenu } from "./filter-menu";
import * as styles from "./styles";
import { ValueControls } from "./value-controls";

/** Places its element, the drop line, at the gap of its index once it has rendered. */
@Directive({ selector: "[placeDropLine]" })
export class PlaceDropLine {
    readonly placeDropLine = input.required<number>();

    constructor() {
        const element: HTMLElement = inject(ElementRef).nativeElement;
        afterRenderEffect(() => placeDropLine(element, this.placeDropLine()));
    }
}

// An area of the field list: its heading (and its axis' order), its element (a named group of
// fields), its items, and the line where a drag would drop.
@Component({
    selector: "area-panel",
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [
        PIVOT_TABLE,
        DropIndicator,
        PlaceDropLine,
        LucideGripVertical,
        AxisOrder,
        FilterMenu,
        ValueControls,
    ],
    host: { class: "contents" },
    template: `
        <section [attr.aria-labelledby]="'full-ui-' + area()" [class]="styles.areaPanel">
            <div [class]="styles.areaHeading">
                <h3 [id]="'full-ui-' + area()" [class]="styles.areaTitle">{{ labels[area()] }}</h3>
                @if (axis(); as axis) {
                    <axis-order [axis]="axis" />
                }
            </div>
            <fieldset [pivotTableArea]="area()" [attr.aria-label]="labels[area()]" [class]="styles.area">
                @if (area() === "values") {
                    <div *pivotTableAreaItem="let item" [pivotTableValue]="item" [class]="styles.value">
                        <value-controls [valueId]="item" />
                    </div>
                } @else {
                    <div *pivotTableAreaItem="let item" [pivotTableField]="item" aria-describedby="full-ui-help"
                        [class]="styles.field">
                        <svg lucideGripVertical aria-hidden="true" [class]="styles.grip"></svg>
                        {{ fieldLabel(item) }}
                        <filter-menu [field]="item" />
                    </div>
                }
                <div *pivotTableDropIndicator="let drop" [placeDropLine]="drop.index" [class]="styles.dropLine"></div>
            </fieldset>
        </section>
    `,
})
export class AreaPanel {
    readonly area = input.required<AreaName>();
    protected readonly styles = styles;
    protected readonly labels = AREA_LABELS;
    protected readonly fieldLabel = fieldLabel;
    /** the axis an order button turns: the rows' or the columns' */
    protected readonly axis = computed((): Axis | undefined => {
        const area = this.area();
        return area === "rows" || area === "cols" ? area : undefined;
    });
}
