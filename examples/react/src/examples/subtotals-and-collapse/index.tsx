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
} from "@fragiola/pivot-table-react";
import { ChevronRight, ChevronsDownUp, ChevronsUpDown } from "lucide-react";
import { useState } from "react";
import { Clickable } from "#/components/atoms/clickable";
import { Field } from "#/components/ui/field";
import { Switch } from "#/components/ui/switch";
import { headerLabel, SALES_FIELDS, valueLabel } from "../_kit/fields";
import { formatValue, styleOf } from "../_kit/format";
import { SALES } from "../_kit/sales";
import * as styles from "./styles";

// Subtotals at every level and grand totals on both axes, each switched on or off
// (`totals.set`), and groups collapsed one by one (their toggles, Enter or Space on a header) or
// all at once (`groups.collapse-all`, `groups.expand-all`). Every level is aggregated once:
// switching a total or collapsing a group only changes which lines show.
const CONFIG: PivotTableDocumentJson = {
    version: 1,
    rows: ["category", "product"],
    cols: ["year", "quarter"],
    values: [{ id: "units", aggregator: "sum", fields: ["units"] }],
    collapsed: { rows: [], cols: [[2023], [2024]] },
};

export default function SubtotalsAndCollapse() {
    return (
        <PivotTable.Root
            defaultConfig={CONFIG}
            records={SALES}
            fields={SALES_FIELDS}
            className={styles.root}
        >
            <Controls />
            <div className={styles.frame}>
                <PivotTable.Table
                    aria-label="Units by category, product, year and quarter"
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

const TOTALS = [
    { key: "subtotals", label: "Subtotals" },
    { key: "rows", label: "Total row" },
    { key: "cols", label: "Total column" },
] as const;

type TotalKey = (typeof TOTALS)[number]["key"];

/** The totals' switches and the collapse buttons. */
function Controls() {
    const { model } = usePivotTable();
    const [totals, setTotals] = useState(() => {
        const { subtotals, rows, cols } = model.get("pivot-table-json").totals;
        return { subtotals, rows, cols };
    });
    const set = (key: TotalKey, on: boolean) => {
        const result = model.run("totals.set", { [key]: on });
        if (result.ok) setTotals(result.value);
    };
    return (
        <div className={styles.toolbar}>
            {TOTALS.map(({ key, label }) => (
                <Field.ChoiceRoot key={key}>
                    <Switch.Root
                        checked={totals[key]}
                        onCheckedChange={(checked) => set(key, checked)}
                    >
                        <Switch.Thumb />
                    </Switch.Root>
                    <Field.Label>{label}</Field.Label>
                </Field.ChoiceRoot>
            ))}
            <Clickable.Button
                variant="ghost"
                size="sm"
                onClick={() => {
                    model.run("groups.collapse-all", { axis: "rows" });
                    model.run("groups.collapse-all", { axis: "cols" });
                }}
            >
                <ChevronsDownUp aria-hidden />
                Collapse all
            </Clickable.Button>
            <Clickable.Button
                variant="ghost"
                size="sm"
                onClick={() => {
                    model.run("groups.expand-all", { axis: "rows" });
                    model.run("groups.expand-all", { axis: "cols" });
                }}
            >
                <ChevronsUpDown aria-hidden />
                Expand all
            </Clickable.Button>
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
    const { model } = usePivotTable();
    const config = model.get("pivot-table-json");
    const value = config.values.find((each) => each.id === state.valueId);
    const label =
        state.kind === "value" && value
            ? valueLabel(value)
            : headerLabel(state, config[state.axis]);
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
    const { model } = usePivotTable();
    const value = model
        .get("pivot-table-json")
        .values.find((each) => each.id === state.valueId);
    return formatValue(state.value, styleOf(state.kind, value?.fields ?? []));
}
