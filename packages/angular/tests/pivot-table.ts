// The tests' shared app and data, packages/react's `pivot-table.tsx` (and packages/vue's) in
// Angular: the same library loans, the directives composed as an app would, in OnPush standalone
// components (as an Angular 22 app's are), a component per row and per cell as an app that wants
// each to refresh alone writes them. Every template counts its refreshes (`{{ seen("Name") }}` runs
// once per refresh of its component), so a render count tells them apart. Every suite
// mounts `App` over `modelOf`, so the setup is never copied. Text is the tests' own (the package has
// none).
import {
    ApplicationRef,
    ChangeDetectionStrategy,
    Component,
    computed,
    inject,
    input,
    output,
    type Type,
} from "@angular/core";
import { type ComponentFixture, TestBed } from "@angular/core/testing";
import {
    type Announcement,
    type AnyFeature,
    type AreaName,
    type CellState,
    createPivotTableModel,
    type DefaultTypes,
    type HeaderCellState,
    PIVOT_TABLE,
    PivotTableCell,
    type PivotTableDocumentJson,
    PivotTableHeaderCell,
    type PivotTableModel,
    type PivotTableOptions,
    type PivotTableRef,
    PivotTableRow,
    type RecordsInput,
} from "../src/public-api";

/** One month of a branch's loans of a genre, in one format. */
export interface Loan {
    readonly branch: string;
    readonly genre: string;
    readonly year: number;
    readonly format: string;
    readonly loans: number;
}

const loan = (
    branch: string,
    genre: string,
    year: number,
    format: string,
    loans: number,
): Loan => ({ branch, genre, year, format, loans });

/** Fourteen rows across three branches, four genres, two years and two formats (React's). */
export const LOANS: readonly Loan[] = [
    loan("Dockside", "poetry", 2023, "print", 4),
    loan("Dockside", "poetry", 2024, "ebook", 6),
    loan("Dockside", "travel", 2023, "print", 9),
    loan("Dockside", "travel", 2024, "print", 2),
    loan("Hillcrest", "comics", 2023, "print", 12),
    loan("Hillcrest", "comics", 2024, "ebook", 7),
    loan("Hillcrest", "poetry", 2024, "print", 3),
    loan("Hillcrest", "science", 2023, "ebook", 5),
    loan("Hillcrest", "science", 2024, "print", 8),
    loan("Millbrook", "comics", 2023, "print", 1),
    loan("Millbrook", "travel", 2023, "ebook", 10),
    loan("Millbrook", "travel", 2024, "print", 11),
    loan("Millbrook", "science", 2024, "print", 6),
    loan("Millbrook", "science", 2024, "ebook", 2),
];

/** The default document: branches and genres down, years across, the loans summed. */
export const DOCUMENT: PivotTableDocumentJson = {
    version: 1,
    rows: ["branch", "genre"],
    cols: ["year"],
    values: [{ id: "n", aggregator: "sum", fields: ["loans"] }],
};

/** A model over the loans (or other records), the document's fields given replacing the default's. */
export function modelOf<const F extends readonly AnyFeature[] = []>(
    json: Partial<PivotTableDocumentJson> = {},
    options: Partial<PivotTableOptions<DefaultTypes, F>> = {},
): PivotTableModel<DefaultTypes, F> {
    return createPivotTableModel<DefaultTypes, F>(
        { ...DOCUMENT, ...json },
        { records: LOANS, ...options },
    );
}

/** The refreshes of each template since the last `countRenders`, by name. */
const renders = new Map<string, number>();

/** Counts one refresh of `name`: a template calls it in a text binding (it renders nothing). */
export function seen(name: string): string {
    renders.set(name, (renders.get(name) ?? 0) + 1);
    return "";
}

/** A cell's content: its value as text (the app's format). */
@Component({
    selector: "cell-text",
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `{{ seen("CellText") }}{{ text() }}`,
})
export class CellText {
    readonly state = input.required<CellState>();
    protected readonly seen = seen;
    protected readonly text = computed(() => {
        const { value } = this.state();
        return value === null ? "" : String(value);
    });
}

/** A header's content: its key's last part, or the tests' word for a total. */
@Component({
    selector: "header-text",
    changeDetection: ChangeDetectionStrategy.OnPush,
    template: `{{ seen("HeaderText") }}{{ text() }}`,
})
export class HeaderText {
    readonly state = input.required<HeaderCellState>();
    protected readonly seen = seen;
    protected readonly text = computed(() => {
        const { key, kind, valueId } = this.state();
        if (kind === "value") return valueId ?? "";
        return kind === "total" ? "Total" : String(key.at(-1));
    });
}

/**
 * A value cell's content, on its `td` (`<td [pivotTableCell]="cell" appCell>`): a component per
 * cell, as an app that wants a cell to refresh alone writes it (an embedded view's reads are its
 * component's, so a view refreshes with every view of its component).
 */
@Component({
    selector: "[appCell]",
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [CellText],
    template: `{{ seen("Cell") }}<cell-text [state]="cell.state()" />`,
})
export class AppCell {
    protected readonly cell = inject(PivotTableCell);
    protected readonly seen = seen;
}

/** A header cell's content, on its `th`, a component per header. */
@Component({
    selector: "[appHeaderCell]",
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [HeaderText],
    template: `{{ seen("HeaderCell") }}<header-text [state]="header.state()" />`,
})
export class AppHeaderCell {
    protected readonly header = inject(PivotTableHeaderCell);
    protected readonly seen = seen;
}

/**
 * A row's parts, on the row's `tr` (`<tr [pivotTableRow]="…" appRow>`): each part as its
 * directive, the cells in their components. It reads the row's state, as an app styling its rows
 * does, so a row whose state changed refreshes (`Row`), and so does a row whose parts a collapse
 * moved (their places are its template's); its cells' components refresh only for their own state.
 */
@Component({
    selector: "[appRow]",
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [PIVOT_TABLE, AppCell, AppHeaderCell],
    host: { "[class.collapsed]": "row.state().collapsed" },
    template: `{{ seen("Row") }}<ng-container *pivotTableRowCell="let cell">
        @if (cell.part === "corner") {
            <td pivotTableCorner></td>
        } @else if (cell.part === "header-cell") {
            <th [pivotTableHeaderCell]="cell" appHeaderCell></th>
        } @else {
            <td [pivotTableCell]="cell" appCell></td>
        }
    </ng-container>`,
})
export class AppRow {
    protected readonly row = inject(PivotTableRow);
    protected readonly seen = seen;
}

export const AREAS: readonly AreaName[] = ["unused", "rows", "cols", "values"];

/** The field list and the table composed as an app does, inside a `[pivotTableRoot]` of yours. */
@Component({
    selector: "app-body",
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [PIVOT_TABLE, AppRow],
    template: `<div pivotTableAreas>
        @for (area of areas; track area) {
            <div [pivotTableArea]="area">
                @if (area === "values") {
                    <div *pivotTableAreaItem="let item" [pivotTableValue]="item">{{ item }}</div>
                } @else {
                    <div *pivotTableAreaItem="let item" [pivotTableField]="item">{{ item }}</div>
                }
            </div>
        }
    </div>
    <table pivotTableTable aria-label="Loans">
        <thead pivotTableHead>
            <tr *pivotTableCols="let rowIndex" [pivotTableRow]="rowIndex" appRow></tr>
        </thead>
        <tbody pivotTableBody>
            <tr *pivotTableRows="let row" [pivotTableRow]="row.rowIndex" appRow></tr>
        </tbody>
    </table>`,
})
export class AppBody {
    protected readonly areas = AREAS;
}

/** The app: a root over a model of the test's (or its own, from its inputs) and the app's body. */
@Component({
    selector: "test-app",
    changeDetection: ChangeDetectionStrategy.OnPush,
    imports: [PIVOT_TABLE, AppBody],
    template: `<div [pivotTableRoot]="model()" [defaultConfig]="defaultConfig()" [records]="records()"
        [pivotTableRef]="pivotTableRef()" (announce)="announce.emit($event)"><app-body /></div>`,
})
export class App {
    readonly model = input<
        PivotTableModel<DefaultTypes, readonly AnyFeature[]> | undefined
    >();
    readonly defaultConfig = input<PivotTableDocumentJson | undefined>();
    readonly records = input<RecordsInput<DefaultTypes> | undefined>();
    readonly pivotTableRef = input<
        PivotTableRef<DefaultTypes, readonly AnyFeature[]> | undefined
    >();
    readonly announce = output<Announcement>();
}

/** Renders `component` (default: the app) with its inputs, and waits for it to be stable. */
export async function mountApp<C = App>(
    inputs: Record<string, unknown>,
    component: Type<C> = App as unknown as Type<C>,
): Promise<ComponentFixture<C>> {
    const fixture = TestBed.createComponent(component);
    for (const [name, value] of Object.entries(inputs)) {
        fixture.componentRef.setInput(name, value);
    }
    await settle();
    return fixture;
}

/** Runs the queued microtasks: what the root renders before the next task. */
export async function microtasks(): Promise<void> {
    for (let i = 0; i < 5; i++) await Promise.resolve();
}

/** Waits for what a change renders: the root's microtask, then Angular's own scheduling. */
export async function settle(): Promise<void> {
    await microtasks();
    await TestBed.inject(ApplicationRef).whenStable();
    await microtasks();
}

/** Counts the templates refreshed for `run`, its renders included, by name. */
export async function countRenders(
    run: () => Promise<void> | void,
): Promise<Record<string, number>> {
    renders.clear();
    await run();
    await settle();
    const counted = Object.fromEntries(renders);
    renders.clear();
    return counted;
}

/** The element at a grid position (a header cell or a cell). */
export const at = (rowIndex: number, colIndex: number) =>
    document.querySelector<HTMLElement>(
        `[data-row-index="${rowIndex}"][data-col-index="${colIndex}"]:not([data-pivot-table-part="row"])`,
    );

/** Every element of a part. */
export const parts = (part: string) => [
    ...document.querySelectorAll<HTMLElement>(
        `[data-pivot-table-part="${part}"]`,
    ),
];

/** The body's text, row by row (each row's cells' text). */
export const bodyText = () =>
    [...document.querySelectorAll("tbody tr")].map((row) =>
        [...row.children].map((cell) => cell.textContent),
    );

/** Presses a key on the focused element, then waits for the render (the root's microtask). */
export async function press(key: string, init: KeyboardEventInit = {}) {
    const target = document.activeElement ?? document.body;
    const event = new KeyboardEvent("keydown", {
        key,
        bubbles: true,
        cancelable: true,
        ...init,
    });
    target.dispatchEvent(event);
    await microtasks();
    return event;
}
