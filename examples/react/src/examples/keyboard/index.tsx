"use client";

import {
    type Announcement,
    type BodyRow,
    type CellState,
    createPivotTableModel,
    type GridCell,
    type HeaderCellState,
    PivotTable,
    type PivotTableDocumentJson,
    useGroupToggle,
    usePivotTableState,
} from "@fragiola/pivot-table-react";
import { ChevronRight } from "lucide-react";
import { useState } from "react";
import { Kbd, KbdGroup } from "#/components/ui/kbd";
import { announcementText } from "../_kit/announce";
import { headerLabel, SALES_FIELDS, valueLabel } from "../_kit/fields";
import { formatValue, styleOf } from "../_kit/format";
import { SALES } from "../_kit/sales";
import * as styles from "./styles";

// The keyboard, the package's: one tab stop for the whole table, and a roving focus over every
// header and cell. A spanned header is one stop, and leaving it keeps the row or column the focus
// came from. Groups collapse on either axis with Enter or Space on their header; in the compact
// row tree, the arrows expand, collapse and walk the tree. What changed is announced as data
// (`onAnnounce`), and said in the app's words in a live region.
const CONFIG: PivotTableDocumentJson = {
    version: 1,
    rows: ["region", "country"],
    cols: ["year", "quarter"],
    values: [{ id: "units", aggregator: "sum", fields: ["units"] }],
    collapsed: { rows: [], cols: [[2023], [2024]] },
};

const KEYS: readonly { keys: readonly string[]; action: string }[] = [
    { keys: ["←", "→", "↑", "↓"], action: "Move between headers and cells" },
    { keys: ["Enter"], action: "Collapse or expand a group" },
    { keys: ["→"], action: "On a row group: expand it, then go in" },
    { keys: ["←"], action: "On a row: collapse it, or go to its group" },
    { keys: ["Home", "End"], action: "First or last of the row" },
    { keys: ["Ctrl", "Home"], action: "First header of the table" },
    { keys: ["Page Down"], action: "Down a page of rows" },
];

export default function Keyboard() {
    const [model] = useState(() =>
        createPivotTableModel(CONFIG, { records: SALES, fields: SALES_FIELDS }),
    );
    const [message, setMessage] = useState("");
    const announce = (announcement: Announcement) => {
        const text = announcementText(
            announcement,
            model.get("pivot-table-json"),
        );
        if (text) setMessage(text);
    };
    return (
        <PivotTable.Root
            model={model}
            onAnnounce={announce}
            className={styles.root}
        >
            <div className={styles.layout}>
                <div className={styles.frame}>
                    <PivotTable.Table
                        aria-label="Units by region, country, year and quarter"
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
                <section
                    aria-labelledby="keyboard-keys"
                    className={styles.keys}
                >
                    <h3 id="keyboard-keys" className={styles.keysTitle}>
                        Keys
                    </h3>
                    <dl className={styles.keyList}>
                        {KEYS.map(({ keys, action }) => (
                            <Shortcut
                                key={action}
                                keys={keys}
                                action={action}
                            />
                        ))}
                    </dl>
                </section>
            </div>
            <p
                role="status"
                data-testid="announcement"
                className={styles.status}
            >
                {message}
            </p>
        </PivotTable.Root>
    );
}

function Shortcut({
    keys,
    action,
}: {
    keys: readonly string[];
    action: string;
}) {
    return (
        <>
            <dt className={styles.keyName}>
                <KbdGroup>
                    {keys.map((key) => (
                        <Kbd key={key}>{key}</Kbd>
                    ))}
                </KbdGroup>
            </dt>
            <dd className={styles.keyAction}>{action}</dd>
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
