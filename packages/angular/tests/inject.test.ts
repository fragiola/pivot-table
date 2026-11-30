// The injection functions of the controls (a filter menu, a value's aggregator and fields, an order
// button) on the app's own elements, the root's controlled and uncontrolled inputs mapped onto
// commands (`[(config)]` with `document.set`, `[records]` with `records.set`), the announcements,
// and the refs: packages/react's hooks tests (and packages/vue's composables tests) in Angular.
import {
    ChangeDetectionStrategy,
    Component,
    input,
    signal,
} from "@angular/core";
import { fireEvent } from "@testing-library/dom";
import { describe, expect, it } from "vitest";
import {
    type Announcement,
    type AnyFeature,
    createPivotTableRef,
    type DefaultTypes,
    injectField,
    injectFieldFilter,
    injectOrderControl,
    injectPivotTable,
    injectPivotTableRef,
    injectValueControls,
    PIVOT_TABLE,
    type PivotTableDocument,
    type PivotTableDocumentJson,
    type PivotTableModel,
    type PivotTableRef,
} from "../src/public-api";
import {
    App,
    AppBody,
    at,
    bodyText,
    DOCUMENT,
    LOANS,
    type Loan,
    modelOf,
    mountApp,
    settle,
} from "./pivot-table";

type Model = PivotTableModel<DefaultTypes, readonly AnyFeature[]>;

const byText = (text: string) =>
    [...document.querySelectorAll("button, label")].find(
        (element) => element.textContent?.trim() === text,
    ) as HTMLElement;
const labelled = (label: string) =>
    document.querySelector(`[aria-label="${label}"]`) as HTMLElement;
const boxes = () => [
    ...document.querySelectorAll<HTMLInputElement>('input[type="checkbox"]'),
];

@Component({
    selector: "filter-menu",
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `<div>
        <input aria-label="Search" [value]="filter.state().search" (input)="filter.setSearch($any($event.target).value)" />
        <output aria-label="Filtered">{{ filter.state().filtered }}</output>
        @for (each of filter.state().values; track each.value) {
            <label>
                <input type="checkbox" [checked]="each.included" [attr.data-value]="each.value" (change)="filter.toggle(each.value)" />
                <span>{{ each.value }} ({{ each.count }})</span>
                <button type="button" (click)="filter.only(each.value)">only {{ each.value }}</button>
            </label>
        }
        <button type="button" (click)="filter.clear()">All</button>
    </div>`,
})
class Menu {
    protected readonly filter = injectFieldFilter("genre");
}

@Component({
    selector: "value-controls",
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `@if (controls.state().value; as value) {
        <div>
            <select aria-label="Aggregator" (change)="controls.setAggregator($any($event.target).value)">
                @for (each of controls.state().aggregators; track each.id) {
                    <option [value]="each.id" [selected]="each.id === value.aggregator">{{ each.id }}</option>
                }
            </select>
            @if (controls.state().aggregator?.inputs === 1) {
                <select aria-label="Field" (change)="controls.setFields([$any($event.target).value])">
                    @for (each of controls.state().fields; track each.name) {
                        <option [value]="each.name" [selected]="each.name === value.fields[0]">{{ each.name }}</option>
                    }
                </select>
            }
            <button type="button" (click)="controls.remove()">Remove</button>
        </div>
    }`,
})
class Controls {
    readonly valueId = input.required<string>();
    protected readonly controls = injectValueControls(() => this.valueId());
}

@Component({
    selector: "sort-button",
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `<button type="button" [attr.aria-pressed]="order.state().active" (click)="order.toggle()">{{ label() }} {{ order.state().direction ?? "" }}</button>`,
})
class Sort {
    readonly label = input.required<string>();
    readonly valueId = input<string>();
    protected readonly order = injectOrderControl("rows", () => ({
        valueId: this.valueId(),
    }));
}

/** An app's selection of the controls, beside the table in the root. */
@Component({
    selector: "with-controls",
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [PIVOT_TABLE, AppBody, Menu, Controls, Sort],
    template: `<div [pivotTableRoot]="model()">
        <app-body />
        @switch (show()) {
            @case ("menu") { <filter-menu /> }
            @case ("controls") { <value-controls valueId="n" /> }
            @case ("sort") { <sort-button label="key" /><sort-button label="value" valueId="n" /> }
        }
    </div>`,
})
class WithControls {
    readonly model = input.required<Model>();
    readonly show = input.required<string>();
}

const select = async (label: string, value: string) => {
    const element = labelled(label) as HTMLSelectElement;
    element.value = value;
    fireEvent.change(element);
    await settle();
};

describe("injectFieldFilter", () => {
    it("lists the values with their counts, toggles one, keeps one only, searches and clears", async () => {
        const model = modelOf();
        await mountApp({ model, show: "menu" }, WithControls);
        expect(
            boxes().map((box) => box.nextElementSibling?.textContent),
        ).toEqual(["comics (3)", "poetry (3)", "science (4)", "travel (4)"]);
        fireEvent.click(
            boxes().find((box) => box.dataset.value === "poetry") as Element,
        );
        await settle();
        expect(model.get("pivot-table-json").filters).toEqual({
            genre: { exclude: ["poetry"] },
        });
        expect(labelled("Filtered").textContent).toBe("true");
        expect(
            boxes().find((box) => box.dataset.value === "poetry")?.checked,
        ).toBe(false);
        // the table follows: Dockside has no poetry row any more
        expect(bodyText().map((row) => row[0])).not.toContain("poetry");
        fireEvent.click(byText("only travel"));
        await settle();
        expect(model.get("pivot-table-json").filters).toEqual({
            genre: { include: ["travel"] },
        });
        const search = labelled("Search") as HTMLInputElement;
        search.value = "CI";
        fireEvent.input(search);
        await settle();
        expect(boxes()).toHaveLength(1);
        fireEvent.click(byText("All"));
        await settle();
        expect(model.get("pivot-table-json").filters).toEqual({});
        expect(labelled("Filtered").textContent).toBe("false");
    });
});

describe("injectValueControls", () => {
    it("picks the aggregator and its fields, and removes the value", async () => {
        const model = modelOf();
        await mountApp({ model, show: "controls" }, WithControls);
        expect(at(1, 1)?.textContent).toBe("13");
        await select("Aggregator", "max");
        expect(at(1, 1)?.textContent).toBe("9");
        await select("Field", "year");
        expect(model.get("pivot-table-json").values[0]?.fields).toEqual([
            "year",
        ]);
        await select("Aggregator", "count");
        expect(labelled("Field")).toBe(null);
        expect(at(1, 1)?.textContent).toBe("2");
        fireEvent.click(byText("Remove"));
        await settle();
        expect(model.get("pivot-table-json").values).toEqual([]);
    });
});

describe("injectOrderControl", () => {
    it("orders an axis by key or by a value's totals, toggling the direction", async () => {
        const model = modelOf({ rows: ["branch"] });
        await mountApp({ model, show: "sort" }, WithControls);
        const branches = () => bodyText().map((row) => row[0]);
        const click = async (text: string) => {
            fireEvent.click(byText(text));
            await settle();
        };
        expect(branches()).toEqual([
            "Dockside",
            "Hillcrest",
            "Millbrook",
            "Total",
        ]);
        expect(byText("key asc").getAttribute("aria-pressed")).toBe("true");
        await click("value");
        expect(branches()).toEqual([
            "Dockside",
            "Millbrook",
            "Hillcrest",
            "Total",
        ]);
        await click("value asc");
        expect(branches()).toEqual([
            "Hillcrest",
            "Millbrook",
            "Dockside",
            "Total",
        ]);
        await click("key");
        expect(model.get("pivot-table-json").order.rows).toEqual({
            by: "key",
            direction: "asc",
        });
        await click("key asc");
        expect(branches()).toEqual([
            "Millbrook",
            "Hillcrest",
            "Dockside",
            "Total",
        ]);
    });
});

/** The engine `Chip` saw. */
let engine: unknown;

@Component({
    selector: "field-chip",
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `<span [attr.data-field]="chip.state().field" [attr.data-filtered]="chip.props()['data-filtered']">{{ chip.state().field }} in {{ chip.state().area }}{{ chip.state().filtered ? " filtered" : "" }}</span>{{ note() }}`,
})
class Chip {
    protected readonly chip = injectField("genre");
    private readonly table = injectPivotTable();
    // read once the root's inputs are set (its template's first render), not in the constructor
    protected note(): string {
        engine = this.table.engine();
        return "";
    }
}

describe("injectField and injectPivotTable", () => {
    it("read a field for the app's own element, and give the model and the engine", async () => {
        @Component({
            selector: "chip-app",
            changeDetection: ChangeDetectionStrategy.OnPush,
            imports: [PIVOT_TABLE, Chip],
            template: `<div [pivotTableRoot]="model()"><field-chip /></div>`,
        })
        class ChipApp {
            readonly model = input.required<Model>();
        }
        const model = modelOf();
        await mountApp({ model }, ChipApp);
        const chip = document.querySelector(
            '[data-field="genre"]',
        ) as HTMLElement;
        expect(chip.textContent).toBe("genre in rows");
        model.run("filter.only", { field: "genre", value: "poetry" });
        await settle();
        expect(chip.textContent).toBe("genre in rows filtered");
        expect(chip.hasAttribute("data-filtered")).toBe(true);
        expect((engine as { adapter: { model: unknown } }).adapter.model).toBe(
            model,
        );
    });
});

/** A root with its own model, controlled by a two-way `[(config)]`. */
@Component({
    selector: "two-way-app",
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [PIVOT_TABLE, AppBody],
    template: `<div pivotTableRoot [(config)]="config" [records]="records" [pivotTableRef]="table()"
        (configChange)="changes().push($event)"><app-body /></div>`,
})
class TwoWay {
    readonly table = input.required<PivotTableRef>();
    readonly changes = input.required<PivotTableDocument[]>();
    readonly config = signal<PivotTableDocumentJson | PivotTableDocument>(
        DOCUMENT,
    );
    protected readonly records = LOANS;
}

/** A root with its own model, given a one-way `[config]` it never changes. */
@Component({
    selector: "one-way-app",
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [PIVOT_TABLE, AppBody],
    template: `<div pivotTableRoot [config]="config" [records]="records" [pivotTableRef]="table()"><app-body /></div>`,
})
class OneWay {
    readonly table = input.required<PivotTableRef>();
    protected readonly config = DOCUMENT;
    protected readonly records = LOANS;
}

describe("the root's own model", () => {
    it("is made from defaultConfig and records, and takes new records with records.set", async () => {
        const fixture = await mountApp({
            defaultConfig: DOCUMENT,
            records: LOANS,
        });
        expect(bodyText().at(-1)).toEqual(["Total", "41", "45", "86"]);
        fixture.componentRef.setInput(
            "records",
            LOANS.slice(0, 2) as readonly Loan[],
        );
        await settle();
        expect(bodyText().at(-1)).toEqual(["Total", "4", "6", "10"]);
    });

    it("is controlled by [(config)]: every change goes to configChange, the app's document is applied", async () => {
        const changes: PivotTableDocument[] = [];
        const table = createPivotTableRef();
        const fixture = await mountApp({ table, changes }, TwoWay);
        const model = table.current?.model;
        if (!model) throw new Error("the ref is attached");
        fixture.componentInstance.config.set({ ...DOCUMENT, rows: ["genre"] });
        await settle();
        expect(model.get("pivot-table-json").rows).toEqual(["genre"]);
        // the app's own change is not echoed back
        expect(changes).toEqual([]);
        model.run("layout.set", { rowLayout: "tabular" });
        await settle();
        expect(changes.map((each) => each.rowLayout)).toEqual(["tabular"]);
        expect(fixture.componentInstance.config()).toBe(
            model.get("pivot-table-json"),
        );
        expect(model.get("pivot-table-json").rowLayout).toBe("tabular");
        expect(document.querySelector("table")?.getAttribute("role")).toBe(
            "grid",
        );
    });

    it("puts back the app's document when it does not take a change", async () => {
        const table = createPivotTableRef();
        await mountApp({ table }, OneWay);
        table.current?.model.run("layout.set", { rowLayout: "tabular" });
        await settle();
        expect(table.current?.model.get("pivot-table-json").rowLayout).toBe(
            "compact",
        );
    });
});

describe("announcements and refs", () => {
    it("emits announce with what the engine announces", async () => {
        const heard: Announcement[] = [];
        const model = modelOf();
        const fixture = await mountApp({ model });
        fixture.componentInstance.announce.subscribe((each) =>
            heard.push(each),
        );
        model.run("group.toggle", { axis: "rows", key: ["Hillcrest"] });
        await settle();
        expect(heard).toEqual([
            {
                kind: "group.toggle",
                axis: "rows",
                key: ["Hillcrest"],
                collapsed: true,
            },
        ]);
    });

    it("attaches a ref while the root is rendered, and renders what reads it again", async () => {
        let table: PivotTableRef | undefined;
        @Component({
            selector: "ref-host",
            changeDetection: ChangeDetectionStrategy.OnPush,
            imports: [App],
            template: `<output>{{ table.current ? "attached" : "none" }}</output>
                @if (show()) { <test-app [model]="model()" [pivotTableRef]="table" /> }`,
        })
        class Host {
            readonly show = input.required<boolean>();
            readonly model = input.required<Model>();
            protected readonly table = injectPivotTableRef();
            constructor() {
                table = this.table;
            }
        }
        const model = modelOf();
        const fixture = await mountApp({ show: true, model }, Host);
        expect(table?.current?.model).toBe(model);
        expect(document.querySelector("output")?.textContent).toBe("attached");
        fixture.componentRef.setInput("show", false);
        await settle();
        expect(table?.current).toBe(null);
        expect(document.querySelector("output")?.textContent).toBe("none");
    });
});
