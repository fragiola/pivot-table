"use client";

import {
    type BodyRow,
    builtInAggregators,
    type CellState,
    defineAggregator,
    type GridCell,
    type HeaderCellState,
    PivotTable,
    type PivotTableDocumentJson,
    useGroupToggle,
    usePivotTableState,
} from "@fragiola/pivot-table-react";
import { median } from "@fragiola/pivot-table-react/aggregators/stats";
import { ChevronRight } from "lucide-react";
import { headerLabel, SALES_FIELDS, valueLabel } from "../_kit/fields";
import { formatValue, styleOf } from "../_kit/format";
import { SALES } from "../_kit/sales";
import * as styles from "./styles";

// An aggregator is a plain spec (`defineAggregator`): an accumulator made per cell (`init`), fed
// each of the cell's records (`push`), read once (`value`). This one is the share of orders worth
// more than a threshold, an option of the value (`options: { over: 1000 }`); its kind, `ratio`,
// tells the app to read it as a percentage. `median` comes from `/aggregators/stats`.
const bigOrders = defineAggregator<{ over: number; big: number; all: number }>({
    id: "bigOrders",
    inputs: 1,
    kind: "ratio",
    // the options are read once, when the accumulator is made
    init: (options) => ({
        over: typeof options.over === "number" ? options.over : 1000,
        big: 0,
        all: 0,
    }),
    push(acc, value) {
        if (typeof value !== "number") return acc;
        acc.all += 1;
        if (value > acc.over) acc.big += 1;
        return acc;
    },
    value: (acc) => (acc.all === 0 ? null : acc.big / acc.all),
});

const AGGREGATORS = [...builtInAggregators, median, bigOrders];

const CONFIG: PivotTableDocumentJson = {
    version: 1,
    rows: ["category"],
    cols: [],
    values: [
        { id: "revenue", aggregator: "sum", fields: ["revenue"] },
        { id: "median", aggregator: "median", fields: ["revenue"] },
        {
            id: "big",
            aggregator: "bigOrders",
            fields: ["revenue"],
            options: { over: 1000 },
        },
    ],
};

/** The app's names for its own aggregator and its options. */
const LABELS: Readonly<Record<string, string>> = {
    median: "Median order",
    big: "Orders over $1,000",
};

export default function CustomAggregator() {
    return (
        <PivotTable.Root
            defaultConfig={CONFIG}
            records={SALES}
            fields={SALES_FIELDS}
            aggregators={AGGREGATORS}
            className={styles.root}
        >
            <div className={styles.frame}>
                <PivotTable.Table
                    aria-label="Revenue, median order and share of big orders by category"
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
            ? (LABELS[value.id] ?? valueLabel(value))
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
