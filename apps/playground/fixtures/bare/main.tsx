// The bare fixture Playwright drives (e2e/fixture.spec.ts): the primitives with native elements,
// no feature installed, no Fragiola UI and no theme. It checks the library's own behaviour and
// accessibility in a real browser: the treegrid, its keyboard, the toggles, the announcements.
import {
    type Announcement,
    type BodyRow,
    type CellState,
    type GridCell,
    type HeaderCellState,
    PivotTable,
    type PivotTableDocumentJson,
    useGroupToggle,
} from "@fragiola/pivot-table-react";
import { StrictMode, useState } from "react";
import { createRoot } from "react-dom/client";
import { orders } from "../shared/orders";

const RECORDS = orders(200);

const CONFIG: PivotTableDocumentJson = {
    version: 1,
    rows: ["shop", "team"],
    cols: ["year", "kind"],
    values: [{ id: "amount", aggregator: "sum", fields: ["amount"] }],
};

const label = (state: HeaderCellState) =>
    state.kind === "total"
        ? "Total"
        : `${String(state.key.at(-1))}${state.kind === "subtotal" ? " total" : ""}`;

function Toggle({ state }: { state: HeaderCellState }) {
    const toggle = useGroupToggle(state);
    return (
        <button
            type="button"
            {...toggle.props}
            aria-label={`Toggle ${label(state)}`}
        >
            {toggle.state.collapsed ? "+" : "-"}
        </button>
    );
}

const renderHeader = (state: HeaderCellState) => (
    <>
        {state.group && <Toggle state={state} />}
        {label(state)}
    </>
);
const renderValue = (state: CellState) =>
    state.value === null ? "" : String(state.value);

function renderCell(cell: GridCell) {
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

function App() {
    const [heard, setHeard] = useState("");
    return (
        <PivotTable.Root
            defaultConfig={CONFIG}
            records={RECORDS}
            onAnnounce={(announcement: Announcement) =>
                setHeard(
                    `${announcement.kind} ${JSON.stringify(announcement.key ?? null)} ${announcement.collapsed ?? ""}`,
                )
            }
        >
            <PivotTable.Table aria-label="Orders">
                <PivotTable.Head>
                    <PivotTable.Cols>{renderHeadRow}</PivotTable.Cols>
                </PivotTable.Head>
                <PivotTable.Body>
                    <PivotTable.Rows>{renderBodyRow}</PivotTable.Rows>
                </PivotTable.Body>
            </PivotTable.Table>
            <p role="status" data-testid="heard">
                {heard}
            </p>
        </PivotTable.Root>
    );
}

const root = document.getElementById("root");
if (root) {
    createRoot(root).render(
        <StrictMode>
            <App />
        </StrictMode>,
    );
}
