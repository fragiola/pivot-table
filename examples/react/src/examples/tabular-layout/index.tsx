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

// Two row layouts over the same configuration (`layout.set`). Compact: one header column, a tree
// whose groups expand and collapse with the arrows (a treegrid). Tabular: one header column per
// row field, each group's header spanning its rows (a grid), with its subtotal row below it.
const CONFIG: PivotTableDocumentJson = {
    version: 1,
    rows: ["region", "country", "channel"],
    cols: ["year"],
    values: [{ id: "revenue", aggregator: "sum", fields: ["revenue"] }],
    rowLayout: "tabular",
    collapsed: { rows: [["East"], ["South"], ["West"]], cols: [] },
};

export default function TabularLayout() {
    return (
        <PivotTable.Root
            defaultConfig={CONFIG}
            records={SALES}
            fields={SALES_FIELDS}
            className={styles.root}
        >
            <Layout />
            <div className={styles.frame}>
                <PivotTable.Table
                    aria-label="Revenue by region, country, channel and year"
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

const LAYOUTS = [
    { value: "tabular", label: "Tabular" },
    { value: "compact", label: "Compact" },
] as const;

/** The row layout: a column per row field, or one tree column. */
function Layout() {
    const { model } = usePivotTable();
    const layout = usePivotTableState(
        (model) => model.get("pivot-table-json").rowLayout,
    );
    return (
        <SegmentedControl.Root
            aria-label="Row layout"
            value={layout}
            onValueChange={(value) => {
                if (value !== "tabular" && value !== "compact") return;
                model.run("layout.set", { rowLayout: value });
            }}
        >
            {LAYOUTS.map((each) => (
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
