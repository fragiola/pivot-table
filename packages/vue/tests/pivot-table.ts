// The tests' shared app and data, packages/react's `pivot-table.tsx` in Vue: the same library loans,
// the primitives composed as an app would, written as templates (compiled at runtime, as an app's
// single-file components are), one component per slot so that every slot is stable (a slot nested
// in another slot or a `v-for` is a dynamic one) and every component named so that a render count
// tells them apart. Every suite mounts `App` over `modelOf`, so the setup is never copied. Text is
// the tests' own (the package has none).
import { mount } from "@vue/test-utils";
import { type Component, type ComponentOptions, defineComponent } from "vue";
import { DragPreview, DropIndicator } from "../src/drag-and-drop";
import {
    type AnyFeature,
    type AreaName,
    createPivotTableModel,
    type DefaultTypes,
    PivotTable,
    type PivotTableDocumentJson,
    type PivotTableModel,
    type PivotTableOptions,
} from "../src/index";
import { flush } from "./render-counter";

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

/** The primitives as a template names them (`<PivotTable.Cell>`), and the drop indicator. */
export const PRIMITIVES: Record<string, Component> = {
    ...Object.fromEntries(
        Object.entries(PivotTable).map(([name, part]) => [
            `PivotTable.${name}`,
            part as Component,
        ]),
    ),
    DropIndicator: DropIndicator as Component,
    DragPreview: DragPreview as Component,
};

/**
 * A component of a template, the primitives and `components` registered in it; `P` types the props
 * its `setup` reads.
 */
export function view<P extends object = Record<string, unknown>>(
    name: string,
    template: string,
    options: {
        props?: string[];
        components?: Record<string, Component>;
        setup?: (props: P) => object;
        inheritAttrs?: boolean;
    } = {},
): Component {
    return defineComponent({
        name,
        props: options.props ?? [],
        components: { ...PRIMITIVES, ...options.components },
        setup: options.setup as ComponentOptions["setup"],
        inheritAttrs: options.inheritAttrs ?? true,
        template,
    });
}

/** A cell's content: its value as text (the app's format). */
export const CellText = view(
    "CellText",
    `{{ state.value === null ? "" : String(state.value) }}`,
    { props: ["state"] },
);

/** A header's content: its key's last part, or the tests' word for a total. */
export const HeaderText = view(
    "HeaderText",
    `{{ state.kind === "value" ? state.valueId : state.kind === "total" ? "Total" : String(state.key.at(-1)) }}`,
    { props: ["state"] },
);

/** Each part of a row as its primitive. */
export const AppCell = view(
    "AppCell",
    `<PivotTable.Corner v-if="cell.part === 'corner'" />
    <PivotTable.HeaderCell v-else-if="cell.part === 'header-cell'" :cell="cell" v-slot="state">
        <HeaderText :state="state" />
    </PivotTable.HeaderCell>
    <PivotTable.Cell v-else :cell="cell" v-slot="state"><CellText :state="state" /></PivotTable.Cell>`,
    { props: ["cell"], components: { CellText, HeaderText } },
);

/** A row of the grid, its parts as `AppCell`. */
export const AppRow = view(
    "AppRow",
    `<PivotTable.Row :row-index="rowIndex" v-slot="{ cell }"><AppCell :cell="cell" /></PivotTable.Row>`,
    { props: ["rowIndex"], components: { AppCell } },
);

/** An area, its items as fields or values named by themselves. */
export const AppArea = view(
    "AppArea",
    `<PivotTable.Area :area="area" v-slot="{ item }">
        <PivotTable.Value v-if="area === 'values'" :value-id="item">{{ item }}</PivotTable.Value>
        <PivotTable.Field v-else :field="item">{{ item }}</PivotTable.Field>
    </PivotTable.Area>`,
    { props: ["area"] },
);

export const AREAS: readonly AreaName[] = ["unused", "rows", "cols", "values"];

/** The table composed as an app does; the root takes its attributes, its slot goes after the table. */
export const App = view(
    "App",
    `<PivotTable.Root v-bind="$attrs">
        <PivotTable.Areas>
            <AppArea area="unused" />
            <AppArea area="rows" />
            <AppArea area="cols" />
            <AppArea area="values" />
        </PivotTable.Areas>
        <PivotTable.Table aria-label="Loans">
            <PivotTable.Head>
                <PivotTable.Cols v-slot="{ rowIndex }"><AppRow :row-index="rowIndex" /></PivotTable.Cols>
            </PivotTable.Head>
            <PivotTable.Body>
                <PivotTable.Rows v-slot="{ row }"><AppRow :row-index="row.rowIndex" /></PivotTable.Rows>
            </PivotTable.Body>
        </PivotTable.Table>
        <slot />
    </PivotTable.Root>`,
    { components: { AppArea, AppRow }, inheritAttrs: false },
);

/** Mounts `component` (the app by default) in the document with `attrs`, and waits for its flush. */
export async function mountApp(
    attrs: Record<string, unknown>,
    options: {
        component?: Component;
        mixins?: ComponentOptions[];
        slots?: Record<string, unknown>;
    } = {},
) {
    const wrapper = mount(options.component ?? App, {
        attrs,
        slots: options.slots as never,
        attachTo: document.body,
        global: { mixins: options.mixins ?? [] },
    });
    await flush();
    return wrapper;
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

/** Presses a key on the focused element, then waits for Vue's flush. */
export async function press(key: string, init: KeyboardEventInit = {}) {
    const target = document.activeElement ?? document.body;
    const event = new KeyboardEvent("keydown", {
        key,
        bubbles: true,
        cancelable: true,
        ...init,
    });
    target.dispatchEvent(event);
    await flush();
    return event;
}
