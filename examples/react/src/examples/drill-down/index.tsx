"use client";

import {
    type BodyRow,
    type CellState,
    createPivotTableModel,
    type GridCell,
    type HeaderCellState,
    type KeyPath,
    PivotTable,
    type PivotTableDocumentJson,
    type PivotTableModel,
    useCell,
    useGroupToggle,
    usePivotTableState,
    type ValueGridCell,
} from "@fragiola/pivot-table-react";
import { ChevronRight } from "lucide-react";
import { createContext, useContext, useState } from "react";
import { Clickable } from "#/components/atoms/clickable";
import { Dialog } from "#/components/ui/dialog";
import {
    headerLabel,
    keyLabel,
    SALES_FIELDS,
    valueLabel,
} from "../_kit/fields";
import { formatDate, formatValue, styleOf } from "../_kit/format";
import type { Sale } from "../_kit/sales";
import { SALES } from "../_kit/sales";
import * as styles from "./styles";

// Drill-down: the records behind a cell. A click on a cell, or Enter on it, opens a dialog with its
// sales: `cell-records-by` gives them, from the cell's row and column keys (`useCell`'s state). The
// cells are your own `td`s here, wired by the part hook `useCell`, so they take a click and a key.
const CONFIG: PivotTableDocumentJson = {
    version: 1,
    rows: ["category", "product"],
    cols: ["year"],
    values: [{ id: "revenue", aggregator: "sum", fields: ["revenue"] }],
    collapsed: { rows: [["Office"], ["Tech"]], cols: [] },
};

/** Opens the records of a cell. */
const DrillContext = createContext<(cell: CellState) => void>(() => {});

/** How many records the dialog lists. */
const SHOWN = 100;

export default function DrillDown() {
    const [model] = useState(() =>
        createPivotTableModel(CONFIG, { records: SALES, fields: SALES_FIELDS }),
    );
    // the cell shown, kept while the dialog closes (its content stays during the exit)
    const [shown, setShown] = useState<CellState | null>(null);
    const [open, setOpen] = useState(false);
    const drill = (cell: CellState) => {
        if (cell.count === 0) return;
        setShown(cell);
        setOpen(true);
    };
    return (
        <PivotTable.Root model={model} className={styles.root}>
            <p className={styles.hint}>
                Click a cell, or press Enter on it, to see its sales.
            </p>
            <DrillContext.Provider value={drill}>
                <div className={styles.frame}>
                    <PivotTable.Table
                        aria-label="Revenue by category, product and year"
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
            </DrillContext.Provider>
            <Dialog.Root open={open} onOpenChange={setOpen}>
                <Dialog.Portal>
                    <Dialog.Backdrop />
                    <Dialog.Content className={styles.dialog}>
                        {shown && <Records model={model} cell={shown} />}
                    </Dialog.Content>
                </Dialog.Portal>
            </Dialog.Root>
        </PivotTable.Root>
    );
}

/** A key's words: its parts' labels, or "every …" for a total. */
function keyWords(key: KeyPath, fields: readonly string[], every: string) {
    return key.length === 0
        ? every
        : key.map((part, level) => keyLabel(fields[level], part)).join(", ");
}

/** The dialog's content: which cell, how many sales, and the first of them. */
function Records({ model, cell }: { model: PivotTableModel; cell: CellState }) {
    const config = model.get("pivot-table-json");
    const records = model.get("cell-records-by", {
        rowKey: cell.rowKey,
        colKey: cell.colKey,
    }) as readonly Sale[];
    const title = `${keyWords(cell.rowKey, config.rows, "Every category")} · ${keyWords(cell.colKey, config.cols, "every year")}`;
    return (
        <>
            <Dialog.Header>
                <Dialog.Title>{title}</Dialog.Title>
                <Dialog.Description>
                    {formatValue(records.length, "integer")} sales,{" "}
                    {formatValue(cell.value, "currency")} in all.
                </Dialog.Description>
            </Dialog.Header>
            <Dialog.Body>
                <div className={styles.recordsFrame}>
                    <table className={styles.records}>
                        <thead>
                            <tr>
                                <th className={styles.recordsHead}>Date</th>
                                <th className={styles.recordsHead}>Country</th>
                                <th className={styles.recordsHead}>Product</th>
                                <th className={styles.recordsHead}>Units</th>
                                <th className={styles.recordsHead}>Revenue</th>
                            </tr>
                        </thead>
                        <tbody>
                            {records.slice(0, SHOWN).map((sale, index) => (
                                // biome-ignore lint/suspicious/noArrayIndexKey: the records have no id
                                <tr key={index}>
                                    <td className={styles.recordsCell}>
                                        {formatDate(sale.date)}
                                    </td>
                                    <td className={styles.recordsCell}>
                                        {sale.country}
                                    </td>
                                    <td className={styles.recordsCell}>
                                        {sale.product}
                                    </td>
                                    <td className={styles.recordsNumber}>
                                        {formatValue(sale.units, "integer")}
                                    </td>
                                    <td className={styles.recordsNumber}>
                                        {formatValue(sale.revenue, "currency")}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
                {records.length > SHOWN && (
                    <p className={styles.more}>
                        The first {SHOWN} of{" "}
                        {formatValue(records.length, "integer")}.
                    </p>
                )}
            </Dialog.Body>
            <Dialog.Footer>
                <Dialog.Close render={<Clickable.Button variant="outline" />}>
                    Close
                </Dialog.Close>
            </Dialog.Footer>
        </>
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
    return <DrillCell cell={cell} />;
}

const renderHeader = (state: HeaderCellState) => <Header state={state} />;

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

/**
 * A value cell on your own `td`: `useCell` gives its state and its props (its role, position and
 * tab stop). A click or Enter opens its records; it says so with `aria-haspopup`.
 */
function DrillCell({ cell }: { cell: ValueGridCell }) {
    const { state, props } = useCell(cell);
    const drill = useContext(DrillContext);
    const value = usePivotTableState((model) =>
        model
            .get("pivot-table-json")
            .values.find((each) => each.id === state.valueId),
    );
    return (
        <td
            {...props}
            aria-haspopup={state.count > 0 ? "dialog" : undefined}
            className={styles.cell}
            onClick={() => drill(state)}
            onKeyDown={(event) => {
                if (event.key !== "Enter") return;
                event.preventDefault();
                drill(state);
            }}
        >
            {formatValue(state.value, styleOf(state.kind, value?.fields ?? []))}
        </td>
    );
}
