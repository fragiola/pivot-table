"use client";

import {
    type BodyRow,
    type CellState,
    createPivotTableModel,
    type GridCell,
    type HeaderCellState,
    PivotTable,
    type PivotTableDocumentJson,
    type PivotTableModel,
    useGroupToggle,
    usePivotTableState,
} from "@fragiola/pivot-table-react";
import {
    type ExportItem,
    textOf,
    toCsv,
    toTsv,
} from "@fragiola/pivot-table-react/export";
import { ChevronRight, ClipboardCopy, Download } from "lucide-react";
import { useState } from "react";
import { Clickable } from "#/components/atoms/clickable";
import { headerLabel, SALES_FIELDS, valueLabel } from "../_kit/fields";
import { formatValue, styleOf } from "../_kit/format";
import { SALES } from "../_kit/sales";
import { download } from "./download";
import * as styles from "./styles";

// The table as text: `toCsv` and `toTsv` (`/export`) write the computed table (`get("table")`) as
// it shows, its spanned headers in their first slot. Values are raw; `format` writes the labels
// (a key's words, a total, a value's name) and leaves the numbers as numbers, rounded, so a
// spreadsheet can sum them. The text is the app's to download, copy or send.
const CONFIG: PivotTableDocumentJson = {
    version: 1,
    rows: ["region"],
    cols: ["year"],
    values: [{ id: "revenue", aggregator: "sum", fields: ["revenue"] }],
};

/** The labels, and the numbers rounded to cents. */
function formatFor(model: PivotTableModel) {
    const config = model.get("pivot-table-json");
    return (value: Parameters<typeof textOf>[0], item: ExportItem) => {
        if (item.part === "cell") {
            return typeof value === "number"
                ? String(Math.round(value * 100) / 100)
                : textOf(value);
        }
        const found = config.values.find(
            (each) => each.id === item.header.valueId,
        );
        return item.header.kind === "value" && found
            ? valueLabel(found)
            : headerLabel(item.header, config[item.axis]);
    };
}

export default function Export() {
    const [model] = useState(() =>
        createPivotTableModel(CONFIG, { records: SALES, fields: SALES_FIELDS }),
    );
    // the CSV, a selection of the model: written again after every change of the table
    const csv = usePivotTableState(
        (each) =>
            toCsv(each.get("table"), {
                format: formatFor(each),
                guardFormulas: true,
            }),
        { model },
    );
    const [status, setStatus] = useState("");
    const tsv = () =>
        toTsv(model.get("table"), {
            format: formatFor(model),
            guardFormulas: true,
        });
    return (
        <PivotTable.Root model={model} className={styles.root}>
            <div className={styles.toolbar}>
                <Clickable.Button
                    variant="outline"
                    size="sm"
                    onClick={() => download(csv, "revenue.csv", "text/csv")}
                >
                    <Download aria-hidden />
                    Download CSV
                </Clickable.Button>
                <Clickable.Button
                    variant="outline"
                    size="sm"
                    onClick={() =>
                        download(
                            tsv(),
                            "revenue.tsv",
                            "text/tab-separated-values",
                        )
                    }
                >
                    <Download aria-hidden />
                    Download TSV
                </Clickable.Button>
                <Clickable.Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                        navigator.clipboard.writeText(tsv()).then(
                            () =>
                                setStatus(
                                    "Copied: paste it into a spreadsheet.",
                                ),
                            () =>
                                setStatus(
                                    "The clipboard is not available here.",
                                ),
                        );
                    }}
                >
                    <ClipboardCopy aria-hidden />
                    Copy for a spreadsheet
                </Clickable.Button>
            </div>
            <p role="status" className={styles.status}>
                {status}
            </p>
            <div className={styles.frame}>
                <PivotTable.Table
                    aria-label="Revenue by region and year"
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
            <figure className={styles.figure}>
                <figcaption className={styles.status}>
                    The CSV, as downloaded
                </figcaption>
                <pre data-testid="csv" className={styles.preview}>
                    {csv}
                </pre>
            </figure>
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
