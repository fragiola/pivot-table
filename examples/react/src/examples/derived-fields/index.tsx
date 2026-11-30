"use client";

import {
    type BodyRow,
    type CellState,
    type FieldConfig,
    type GridCell,
    type HeaderCellState,
    type KeyPath,
    type LineKind,
    PivotTable,
    type PivotTableDocumentJson,
    useGroupToggle,
    usePivotTableState,
} from "@fragiola/pivot-table-react";
import { bin, datePart } from "@fragiola/pivot-table-react/derive";
import { ChevronRight } from "lucide-react";
import { keyLabel, SALES_FIELDS, valueLabel } from "../_kit/fields";
import { formatValue, styleOf } from "../_kit/format";
import { SALES } from "../_kit/sales";
import * as styles from "./styles";

// Fields the records do not have, computed from the ones they do, once per record when the records
// are indexed (`derive` in the fields config): the order's year and quarter read from its date
// (`datePart`, in UTC), and its size, the units binned by tens (`bin`: a bin's lower bound, a
// number, so the bins sort as numbers). A derived field groups, filters and orders like any other.
const FIELDS: readonly FieldConfig[] = [
    ...SALES_FIELDS,
    { name: "orderYear", derive: datePart("date", "year") },
    { name: "orderQuarter", derive: datePart("date", "quarter") },
    { name: "size", derive: bin("units", 10) },
];

const CONFIG: PivotTableDocumentJson = {
    version: 1,
    rows: ["orderYear", "orderQuarter"],
    cols: ["size"],
    values: [{ id: "orders", aggregator: "count", fields: [] }],
    collapsed: { rows: [[2023], [2024]], cols: [] },
};

export default function DerivedFields() {
    return (
        <PivotTable.Root
            defaultConfig={CONFIG}
            records={SALES}
            fields={FIELDS}
            className={styles.root}
        >
            <div className={styles.frame}>
                <PivotTable.Table
                    aria-label="Orders by order year, quarter and size"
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

/** A derived key's words: a bin as its range of units, a quarter as `Q2`. */
function derivedLabel(field: string | undefined, value: KeyPath[number]) {
    if (field === "size" && typeof value === "number") {
        return `${value + 1}–${value + 10} units`;
    }
    return keyLabel(field === "orderQuarter" ? "quarter" : field, value);
}

/** A header's label by the derived fields' words, or the words for a total or a subtotal. */
function derivedHeaderLabel(
    header: { key: KeyPath; kind: LineKind | "value" },
    fields: readonly string[],
) {
    if (header.kind === "total") return "Total";
    const last = derivedLabel(
        fields[header.key.length - 1],
        header.key.at(-1) ?? null,
    );
    return header.kind === "subtotal" ? `${last} total` : last;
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
            : derivedHeaderLabel(state, config[state.axis]);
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
