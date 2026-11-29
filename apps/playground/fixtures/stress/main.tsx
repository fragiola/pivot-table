// The stress fixture Playwright drives (e2e/stress.spec.ts): every feature installed
// (`dragAndDrop()`, `virtualization()`), 20,000 records, unstyled but for the sizes a window needs.
// It checks the features together in a real browser: a field dragged while the table is windowed,
// a scroll that renders only what comes into view, and axe on both.
import {
    type BodyRow,
    type CellState,
    createPivotTableModel,
    type GridCell,
    type HeaderCellState,
    PivotTable,
} from "@fragiola/pivot-table-react";
import {
    DropIndicator,
    dragAndDrop,
} from "@fragiola/pivot-table-react/drag-and-drop";
import { virtualization } from "@fragiola/pivot-table-react/virtualization";
import { StrictMode, useState } from "react";
import { createRoot } from "react-dom/client";
import { orders } from "../shared/orders";

const FEATURES = [dragAndDrop(), virtualization({ overscan: 2 })];
const AREAS = ["unused", "rows", "cols", "values"] as const;

const renderHeader = (state: HeaderCellState) =>
    state.kind === "total"
        ? "Total"
        : state.kind === "value"
          ? String(state.valueId)
          : `${String(state.key.at(-1))}${state.kind === "subtotal" ? " total" : ""}`;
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
const renderField = (name: string) => (
    <PivotTable.Field
        field={name}
        style={{ display: "inline-block", padding: 4 }}
    >
        {name}
    </PivotTable.Field>
);
const renderValueItem = (valueId: string) => (
    <PivotTable.Value valueId={valueId}>{valueId}</PivotTable.Value>
);

function App() {
    const [model] = useState(() =>
        createPivotTableModel(
            {
                version: 1,
                rows: ["shop", "team", "month"],
                cols: ["year", "kind"],
                values: [
                    { id: "amount", aggregator: "sum", fields: ["amount"] },
                ],
            },
            { records: orders(20_000, 3), features: FEATURES },
        ),
    );
    return (
        <PivotTable.Root
            model={model}
            data-testid="scroller"
            style={{ height: 400, overflow: "auto" }}
        >
            <PivotTable.Areas style={{ display: "flex", gap: 8 }}>
                {AREAS.map((area) => (
                    <PivotTable.Area
                        key={area}
                        area={area}
                        aria-label={area}
                        role="group"
                        style={{
                            minWidth: 120,
                            minHeight: 32,
                            border: "1px solid",
                        }}
                    >
                        {area === "values" ? renderValueItem : renderField}
                    </PivotTable.Area>
                ))}
            </PivotTable.Areas>
            {AREAS.map((area) => (
                <DropIndicator
                    key={area}
                    area={area}
                    data-testid={`drop-${area}`}
                />
            ))}
            <PivotTable.Table aria-label="Orders">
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

const root = document.getElementById("root");
if (root) {
    createRoot(root).render(
        <StrictMode>
            <App />
        </StrictMode>,
    );
}
