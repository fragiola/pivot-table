"use client";

import {
    type BodyRow,
    type CellState,
    type GridCell,
    type HeaderCellState,
    PivotTable,
    type PivotTableDocumentJson,
    useGroupToggle,
    usePivotTableState,
} from "@fragiola/pivot-table-react";
import { virtualization } from "@fragiola/pivot-table-react/virtualization";
import { ChevronRight } from "lucide-react";
import { useState } from "react";
import { headerLabel, SALES_FIELDS, valueLabel } from "../_kit/fields";
import { formatValue, styleOf } from "../_kit/format";
import { generateSales } from "../_kit/sales";
import * as styles from "./styles";

// 100,000 sales, four row levels and two column levels: about 1,200 rows of 16 columns, every
// level aggregated. The records are indexed once and grouped once; a collapse, an order or a new
// value never goes back over them. `virtualization()` renders only the rows and columns in view
// (and a few past each edge), with the head and the row headers sticky: scrolling renders the
// lines that come into view, nothing else.
const CONFIG: PivotTableDocumentJson = {
    version: 1,
    rows: ["region", "country", "product", "month"],
    cols: ["year", "quarter"],
    values: [{ id: "units", aggregator: "sum", fields: ["units"] }],
};

const FEATURES = [
    virtualization({ estimateRowSize: 34, estimateColSize: 96, overscan: 6 }),
];

const COUNT = 100_000;

export default function LargeData() {
    const [records] = useState(() => generateSales(COUNT, 11));
    return (
        <div className={styles.layout}>
            <p className={styles.caption}>
                {formatValue(COUNT, "integer")} sales, grouped once.
            </p>
            <PivotTable.Root
                defaultConfig={CONFIG}
                records={records}
                fields={SALES_FIELDS}
                features={FEATURES}
                className={styles.root}
            >
                <PivotTable.Table
                    aria-label="Units of 100,000 sales by region, country, product, month, year and quarter"
                    className={styles.table}
                >
                    <PivotTable.Head>
                        <PivotTable.Cols>{renderHeadRow}</PivotTable.Cols>
                    </PivotTable.Head>
                    <PivotTable.Body>
                        <PivotTable.Rows>{renderBodyRow}</PivotTable.Rows>
                    </PivotTable.Body>
                </PivotTable.Table>
            </PivotTable.Root>
        </div>
    );
}

// The children functions read only their argument, so they live outside the component: stable,
// each is called again only for a row or a cell that changed.
function renderHeadRow(rowIndex: number) {
    return <PivotTable.Row rowIndex={rowIndex}>{renderCell}</PivotTable.Row>;
}

function renderBodyRow(row: BodyRow) {
    return (
        <PivotTable.Row rowIndex={row.rowIndex}>{renderCell}</PivotTable.Row>
    );
}

function renderCell(cell: GridCell) {
    if (cell.part === "corner") {
        return <PivotTable.Corner className={styles.corner} />;
    }
    if (cell.part === "header-cell") {
        return (
            <PivotTable.HeaderCell
                cell={cell}
                className={styles.header}
                style={styles.headerStyle}
            >
                {renderHeader}
            </PivotTable.HeaderCell>
        );
    }
    return (
        <PivotTable.Cell cell={cell} className={styles.cell}>
            {renderValue}
        </PivotTable.Cell>
    );
}

const renderHeader = (state: HeaderCellState) => <Header state={state} />;
const renderValue = (state: CellState) => <Value state={state} />;

/** A header's label, after its collapse toggle when it is a group. */
function Header({ state }: { state: HeaderCellState }) {
    // the label is a selection of the model: the header renders again only when it changes
    const label = usePivotTableState((model) => {
        const config = model.get("pivot-table-json");
        const value = config.values.find((each) => each.id === state.valueId);
        return state.kind === "value" && value
            ? valueLabel(value)
            : headerLabel(state, config[state.axis]);
    });
    return (
        <span className={styles.headerContent}>
            {state.group ? (
                <GroupToggle state={state} label={label} />
            ) : (
                state.axis === "rows" && <span className={styles.toggleSpace} />
            )}
            {label}
        </span>
    );
}

/** The group's collapse toggle: the hook wires `aria-expanded` and the click; the name is yours. */
function GroupToggle({
    state,
    label,
}: {
    state: HeaderCellState;
    label: string;
}) {
    const toggle = useGroupToggle(state);
    return (
        <button
            type="button"
            {...toggle.props}
            aria-label={`${toggle.state.collapsed ? "Expand" : "Collapse"} ${label}`}
            className={styles.toggle}
        >
            <ChevronRight aria-hidden />
        </button>
    );
}

/** A cell's value in its value's style: money for revenue, a whole number for a count. */
function Value({ state }: { state: CellState }) {
    const value = usePivotTableState((model) =>
        model
            .get("pivot-table-json")
            .values.find((each) => each.id === state.valueId),
    );
    return formatValue(state.value, styleOf(state.kind, value?.fields ?? []));
}
