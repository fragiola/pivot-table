import {
    ChangeDetectionStrategy,
    Component,
    computed,
    input,
} from "@angular/core";
import {
    type AreaName,
    type Axis,
    PIVOT_TABLE,
} from "@fragiola/pivot-table-angular";
import { DropIndicator } from "@fragiola/pivot-table-angular/drag-and-drop";
import {
    LucideColumns3,
    LucideList,
    LucideRows3,
    LucideSigma,
} from "@lucide/angular";
import { AREA_LABELS } from "../_kit/fields";
import { AxisOrder } from "./axis-order";
import { FieldChip } from "./field-chip";
import { FilterMenu } from "./filter-menu";
import * as styles from "./styles";
import { ValueMenu } from "./value-menu";

/** What an empty zone says. */
const HINTS: Record<AreaName, string> = {
    unused: "Drag fields here",
    rows: "Drag fields here",
    cols: "Drag fields here",
    values: "Drop a field to add a value",
};

// A zone: the area's element (a named group of fields) is the whole zone, so a drag drops on any
// of it. Its title (and its axis' order), its items or a hint when it has none, and the line where
// a drag would drop (the fields aside have no order: the zone's frame is enough).
@Component({
    selector: "area-zone",
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [
        PIVOT_TABLE,
        DropIndicator,
        LucideColumns3,
        LucideList,
        LucideRows3,
        LucideSigma,
        AxisOrder,
        FieldChip,
        FilterMenu,
        ValueMenu,
    ],
    host: { class: "contents" },
    template: `
        <fieldset [pivotTableArea]="area()" #zone="pivotTableArea" [attr.aria-labelledby]="'full-ui-' + area()"
            [class]="zoneClass()">
            <div [class]="styles.zoneHead">
                <h3 [id]="'full-ui-' + area()" [class]="styles.zoneTitle">
                    @switch (area()) {
                        @case ("unused") { <svg lucideList aria-hidden="true"></svg> }
                        @case ("rows") { <svg lucideRows3 aria-hidden="true"></svg> }
                        @case ("cols") { <svg lucideColumns3 aria-hidden="true"></svg> }
                        @case ("values") { <svg lucideSigma aria-hidden="true"></svg> }
                    }
                    {{ labels[area()] }}
                </h3>
                @if (axis(); as axis) {
                    <axis-order [axis]="axis" />
                }
            </div>
            <div [class]="itemsClass()">
                @if (area() === "values") {
                    <div *pivotTableAreaItem="let item" [pivotTableValue]="item" [class]="styles.value">
                        <value-menu [valueId]="item" />
                    </div>
                } @else {
                    <div *pivotTableAreaItem="let item" [pivotTableField]="item" aria-describedby="full-ui-help"
                        [class]="styles.field">
                        <field-chip [field]="item" />
                        <filter-menu [field]="item" />
                    </div>
                }
                @if (zone.state().empty) {
                    <p [class]="styles.hint">{{ hint() }}</p>
                }
            </div>
            @if (area() !== "unused" && !zone.state().empty) {
                <div *pivotTableDropIndicator [class]="styles.dropLine"></div>
            }
        </fieldset>
    `,
})
export class AreaZone {
    readonly area = input.required<AreaName>();
    protected readonly styles = styles;
    protected readonly labels = AREA_LABELS;
    protected readonly zoneClass = computed(() => styles.zone(this.area()));
    protected readonly itemsClass = computed(() =>
        styles.zoneItems(this.area()),
    );
    protected readonly hint = computed(() => HINTS[this.area()]);
    /** the axis an order button turns: the rows' or the columns' */
    protected readonly axis = computed((): Axis | undefined => {
        const area = this.area();
        return area === "rows" || area === "cols" ? area : undefined;
    });
}
