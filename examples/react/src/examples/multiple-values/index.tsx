"use client";

import {
    type BodyRow,
    type CellState,
    type GridCell,
    type HeaderCellState,
    PivotTable,
    type PivotTableDocumentJson,
    useGroupToggle,
    usePivotTable,
    usePivotTableState,
} from "@fragiola/pivot-table-react";
import { ChevronRight } from "lucide-react";
import { SegmentedControl } from "#/components/ui/segmented-control";
import { headerLabel, SALES_FIELDS, valueLabel } from "../_kit/fields";
import { formatValue, styleOf } from "../_kit/format";
import { SALES } from "../_kit/sales";
import * as styles from "./styles";

// Several values side by side: revenue, units and the average order, each with its own
// aggregator. With two values or more, the values make a header level of their own, on the
// columns or on the rows (`values.set-axis`); each value's cells read in its own style.
const CONFIG: PivotTableDocumentJson = {
    version: 1,
    rows: ["category"],
    cols: ["year"],
    values: [
        { id: "revenue", aggregator: "sum", fields: ["revenue"] },
        { id: "units", aggregator: "sum", fields: ["units"] },
        { id: "average", aggregator: "average", fields: ["revenue"] },
    ],
    valuesAxis: "cols",
};

export default function MultipleValues() {
    return (
        <PivotTable.Root
            defaultConfig={CONFIG}
            records={SALES}
            fields={SALES_FIELDS}
            className={styles.root}
        >
            <ValuesAxis />
            <div className={styles.frame}>
                <PivotTable.Table
                    aria-label="Revenue, units and average order by category and year"
                    className={styles.table}
                >
                    <PivotTable.Head>
                        <PivotTable.Cols>{renderHeadRow}</PivotTable.Cols>
                    </PivotTable.Head>
                    <PivotTable.Body>
                        <PivotTable.Rows>{renderBodyRow}</PivotTable.Rows>
                    </PivotTable.Body>
                </PivotTable.Table>
            </div>
        </PivotTable.Root>
    );
}

const AXES = [
    { value: "cols", label: "Across" },
    { value: "rows", label: "Down" },
] as const;

/** Where the values go: a header level of the columns, or of the rows. */
function ValuesAxis() {
    const { model } = usePivotTable();
    const axis = usePivotTableState(
        (model) => model.get("pivot-table-json").valuesAxis,
    );
    return (
        <SegmentedControl.Root
            aria-label="Values"
            value={axis}
            onValueChange={(value) => {
                if (value !== "rows" && value !== "cols") return;
                model.run("values.set-axis", { axis: value });
            }}
        >
            {AXES.map((each) => (
                <SegmentedControl.Item key={each.value} value={each.value}>
                    <SegmentedControl.ItemText>
                        {each.label}
                    </SegmentedControl.ItemText>
                </SegmentedControl.Item>
            ))}
        </SegmentedControl.Root>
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
