// A wide table: 1,000 column lines (days across, two values) over 50,000 records, windowed on
// both axes. Unstyled on purpose: it shows the column window and the sticky row headers, not a
// look. Dev-only, never shipped.
import {
    type BodyRow,
    type CellState,
    type GridCell,
    type HeaderCellState,
    PivotTable,
    type PivotTableDocumentJson,
} from "@fragiola/pivot-table-react";
import { virtualization } from "@fragiola/pivot-table-react/virtualization";
import { useState } from "react";

export const title = "1,000 columns";

const FEATURES = [virtualization({ colSize: 72, rowSize: 28 })];

const CONFIG: PivotTableDocumentJson = {
    version: 1,
    rows: ["group"],
    cols: ["day"],
    values: [
        { id: "sum", aggregator: "sum", fields: ["n"] },
        { id: "count", aggregator: "count", fields: [] },
    ],
};

/** `count` records over 20 groups and 500 days. */
function records(count: number) {
    return Array.from({ length: count }, (_, i) => ({
        group: `g${i % 20}`,
        day: (i * 7) % 500,
        n: i % 13,
    }));
}

const renderHeader = (state: HeaderCellState) =>
    state.kind === "total"
        ? "Total"
        : String(state.key.at(-1) ?? state.valueId);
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

export default function WideTable() {
    const [data] = useState(() => records(50_000));
    return (
        <PivotTable.Root
            defaultConfig={CONFIG}
            records={data}
            features={FEATURES}
            style={{ height: 480, overflow: "auto" }}
        >
            <PivotTable.Table aria-label="Wide table">
                <PivotTable.Head>
                    <PivotTable.Cols>{renderHeadRow}</PivotTable.Cols>
                </PivotTable.Head>
                <PivotTable.Body>
                    <PivotTable.Rows>{renderBodyRow}</PivotTable.Rows>
                </PivotTable.Body>
            </PivotTable.Table>
        </PivotTable.Root>
    );
}
