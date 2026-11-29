"use client";

import {
    type BodyRow,
    type CellState,
    type GridCell,
    type HeaderCellState,
    PivotTable,
    type PivotTableDocumentJson,
    type Scalar,
    useGroupToggle,
} from "@fragiola/pivot-table-react";
import { ChevronRight } from "lucide-react";

import { SALES_FIELDS } from "../_kit/fields";
import { numberFormat } from "../_kit/format";
import { SALES } from "../_kit/sales";
import * as styles from "./styles";

// Right to left, as an Arabic interface reads: `dir="rtl"` on the root, and nothing else to
// change in the package. The columns run from the right, the compact tree indents from the right,
// and the arrows follow the reading direction (Left moves on to the next column, Right goes back;
// on a row group, Left expands it and goes in). The words and the digits are the app's: Arabic
// labels, and `Intl.NumberFormat` in an Arabic locale.
const CONFIG: PivotTableDocumentJson = {
    version: 1,
    rows: ["region", "category"],
    cols: ["year"],
    values: [{ id: "units", aggregator: "sum", fields: ["units"] }],
    collapsed: { rows: [["East"], ["South"], ["West"]], cols: [] },
};

const LOCALE = "ar-EG";

/** The app's words for the data's keys. */
const WORDS: Readonly<Record<string, string>> = {
    North: "الشمال",
    South: "الجنوب",
    East: "الشرق",
    West: "الغرب",
    Furniture: "الأثاث",
    Office: "المكتب",
    Tech: "التقنية",
};

/** A key's label in Arabic: a word, or a number (a year) in Arabic digits, without grouping. */
function arabic(value: Scalar): string {
    if (typeof value === "number") {
        return new Intl.NumberFormat(LOCALE, { useGrouping: false }).format(
            value,
        );
    }
    return WORDS[String(value)] ?? String(value);
}

export default function Rtl() {
    return (
        <PivotTable.Root
            defaultConfig={CONFIG}
            records={SALES}
            fields={SALES_FIELDS}
            dir="rtl"
            lang="ar"
            className={styles.root}
        >
            <p className={styles.caption}>
                الوحدات المباعة حسب المنطقة والفئة والسنة
            </p>
            <div className={styles.frame}>
                <PivotTable.Table
                    aria-label="الوحدات حسب المنطقة والسنة"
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

/** A header's label in Arabic, after its collapse toggle when it is a group. */
function Header({ state }: { state: HeaderCellState }) {
    const label =
        state.kind === "total"
            ? "المجموع"
            : `${arabic(state.key.at(-1) ?? null)}${state.kind === "subtotal" ? " (المجموع)" : ""}`;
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

/** The group's collapse toggle, named in Arabic: "طي" (collapse) or "توسيع" (expand). */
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
            aria-label={`${toggle.state.collapsed ? "توسيع" : "طي"} ${label}`}
            className={styles.toggle}
        >
            <ChevronRight aria-hidden />
        </button>
    );
}

/** A cell's value in Arabic digits. */
function Value({ state }: { state: CellState }) {
    return typeof state.value === "number"
        ? numberFormat("integer", LOCALE).format(state.value)
        : "";
}
