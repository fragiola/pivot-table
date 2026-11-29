// The tests' shared app and data: a small library's loans, written for these tests. Every suite
// renders `App` (the primitives composed as an app would, with stable children functions at module
// level) over `modelOf`, so the setup is never copied. Text is the tests' own (the package has
// none).
import { act } from "@testing-library/react";
import {
    type AnyFeature,
    type AreaName,
    type BodyRow,
    type CellState,
    createPivotTableModel,
    type DefaultTypes,
    type GridCell,
    type HeaderCellState,
    PivotTable,
    type PivotTableDocumentJson,
    type PivotTableModel,
    type PivotTableOptions,
    type RootProps,
} from "../src/index";

/** One month of a branch's loans of a genre, in one format. */
export interface Loan {
    readonly branch: string;
    readonly genre: string;
    readonly year: number;
    readonly format: string;
    readonly loans: number;
}

/** Fourteen rows across three branches, four genres, two years and two formats. */
export const LOANS: readonly Loan[] = [
    {
        branch: "Dockside",
        genre: "poetry",
        year: 2023,
        format: "print",
        loans: 4,
    },
    {
        branch: "Dockside",
        genre: "poetry",
        year: 2024,
        format: "ebook",
        loans: 6,
    },
    {
        branch: "Dockside",
        genre: "travel",
        year: 2023,
        format: "print",
        loans: 9,
    },
    {
        branch: "Dockside",
        genre: "travel",
        year: 2024,
        format: "print",
        loans: 2,
    },
    {
        branch: "Hillcrest",
        genre: "comics",
        year: 2023,
        format: "print",
        loans: 12,
    },
    {
        branch: "Hillcrest",
        genre: "comics",
        year: 2024,
        format: "ebook",
        loans: 7,
    },
    {
        branch: "Hillcrest",
        genre: "poetry",
        year: 2024,
        format: "print",
        loans: 3,
    },
    {
        branch: "Hillcrest",
        genre: "science",
        year: 2023,
        format: "ebook",
        loans: 5,
    },
    {
        branch: "Hillcrest",
        genre: "science",
        year: 2024,
        format: "print",
        loans: 8,
    },
    {
        branch: "Millbrook",
        genre: "comics",
        year: 2023,
        format: "print",
        loans: 1,
    },
    {
        branch: "Millbrook",
        genre: "travel",
        year: 2023,
        format: "ebook",
        loans: 10,
    },
    {
        branch: "Millbrook",
        genre: "travel",
        year: 2024,
        format: "print",
        loans: 11,
    },
    {
        branch: "Millbrook",
        genre: "science",
        year: 2024,
        format: "print",
        loans: 6,
    },
    {
        branch: "Millbrook",
        genre: "science",
        year: 2024,
        format: "ebook",
        loans: 2,
    },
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

/** A cell's content: its value as text (the app's format). */
export function CellText(props: { state: CellState }) {
    const { value } = props.state;
    return <>{value === null ? "" : String(value)}</>;
}

/** A header's content: its key's last part, or the tests' word for a total. */
export function HeaderText(props: { state: HeaderCellState }) {
    const { key, kind, valueId } = props.state;
    if (kind === "value") return <>{valueId}</>;
    return <>{kind === "total" ? "Total" : String(key.at(-1))}</>;
}

const renderValue = (state: CellState) => <CellText state={state} />;
const renderHeader = (state: HeaderCellState) => <HeaderText state={state} />;

/** Each part of a row as its primitive. */
export function renderCell(cell: GridCell) {
    if (cell.part === "corner") return <PivotTable.Corner />;
    if (cell.part === "header-cell") {
        return (
            <PivotTable.HeaderCell cell={cell}>
                {renderHeader}
            </PivotTable.HeaderCell>
        );
    }
    return <PivotTable.Cell cell={cell}>{renderValue}</PivotTable.Cell>;
}

const renderHeadRow = (rowIndex: number) => (
    <PivotTable.Row rowIndex={rowIndex}>{renderCell}</PivotTable.Row>
);
const renderBodyRow = (row: BodyRow) => (
    <PivotTable.Row rowIndex={row.rowIndex}>{renderCell}</PivotTable.Row>
);
const renderField = (name: string) => (
    <PivotTable.Field field={name}>{name}</PivotTable.Field>
);
const renderValueItem = (valueId: string) => (
    <PivotTable.Value valueId={valueId}>{valueId}</PivotTable.Value>
);

export const AREAS: readonly AreaName[] = ["unused", "rows", "cols", "values"];

/** The table composed as an app does; `children` go inside the root, after the table. */
export function App(
    props: Omit<RootProps<DefaultTypes, readonly AnyFeature[]>, "children"> & {
        children?: React.ReactNode;
    },
) {
    const { children, ...root } = props;
    return (
        <PivotTable.Root {...(root as RootProps)}>
            <PivotTable.Areas>
                {AREAS.map((area) => (
                    <PivotTable.Area key={area} area={area}>
                        {area === "values" ? renderValueItem : renderField}
                    </PivotTable.Area>
                ))}
            </PivotTable.Areas>
            <PivotTable.Table aria-label="Loans">
                <PivotTable.Head>
                    <PivotTable.Cols>{renderHeadRow}</PivotTable.Cols>
                </PivotTable.Head>
                <PivotTable.Body>
                    <PivotTable.Rows>{renderBodyRow}</PivotTable.Rows>
                </PivotTable.Body>
            </PivotTable.Table>
            {children}
        </PivotTable.Root>
    );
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

/** Presses a key on the focused element. */
export function press(key: string, init: KeyboardEventInit = {}) {
    const target = document.activeElement ?? document.body;
    const event = new KeyboardEvent("keydown", {
        key,
        bubbles: true,
        cancelable: true,
        ...init,
    });
    act(() => {
        target.dispatchEvent(event);
    });
    return event;
}
