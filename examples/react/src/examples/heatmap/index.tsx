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
import { ChevronRight } from "lucide-react";
import { type CSSProperties, createContext, useContext, useState } from "react";
import { SegmentedControl } from "#/components/ui/segmented-control";
import { headerLabel, SALES_FIELDS, valueLabel } from "../_kit/fields";
import { formatValue } from "../_kit/format";
import { SALES } from "../_kit/sales";
import * as styles from "./styles";

// A heatmap is data, not a look: `value-scale-by` gives the smallest and largest value of the
// leaf cells (all of them, one row's or one column's), and each cell paints its place on that
// scale its own way, here a layer of the theme's heat colour. Totals stay plain.
const CONFIG: PivotTableDocumentJson = {
    version: 1,
    rows: ["product"],
    cols: ["month"],
    values: [{ id: "units", aggregator: "sum", fields: ["units"] }],
};

type Scope = "all" | "row" | "col";

/** The scale the cells read: every cell's, their row's, or their column's. */
const ScopeContext = createContext<Scope>("all");

const SCOPES = [
    { value: "all", label: "Whole table" },
    { value: "row", label: "Each row" },
    { value: "col", label: "Each column" },
] as const;

export default function Heatmap() {
    const [scope, setScope] = useState<Scope>("all");
    return (
        <PivotTable.Root
            defaultConfig={CONFIG}
            records={SALES}
            fields={SALES_FIELDS}
            className={styles.root}
        >
            <div className={styles.toolbar}>
                <SegmentedControl.Root
                    aria-label="Scale"
                    value={scope}
                    onValueChange={(value) => {
                        if (SCOPES.some((each) => each.value === value)) {
                            setScope(value as Scope);
                        }
                    }}
                >
                    {SCOPES.map((each) => (
                        <SegmentedControl.Item
                            key={each.value}
                            value={each.value}
                        >
                            <SegmentedControl.ItemText>
                                {each.label}
                            </SegmentedControl.ItemText>
                        </SegmentedControl.Item>
                    ))}
                </SegmentedControl.Root>
                <p className={styles.legend}>
                    Fewer units
                    <span aria-hidden className={styles.legendScale} />
                    More units
                </p>
            </div>
            <ScopeContext.Provider value={scope}>
                <div className={styles.frame}>
                    <PivotTable.Table
                        aria-label="Units by product and month"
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
            </ScopeContext.Provider>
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

/**
 * A cell's value over its heat. It reads the scale itself, so a change of scope (the context)
 * renders the cells again; a total reads none.
 */
function Value({ state }: { state: CellState }) {
    const scope = useContext(ScopeContext);
    // the scale is a selection of the model: a change of it renders the cell again; a total's none
    const plain = state.subtotal || state.total;
    const scale = usePivotTableState((model) =>
        plain || state.valueId === null
            ? null
            : model.get("value-scale-by", {
                  valueId: state.valueId,
                  scope,
                  ...(scope === "row" && { key: [...state.rowKey] }),
                  ...(scope === "col" && { key: [...state.colKey] }),
              }),
    );
    const text = formatValue(state.value, "integer");
    if (!scale || typeof state.value !== "number") return text;
    const { min, max } = scale;
    const heat =
        min === null || max === null || max === min
            ? 1
            : (state.value - min) / (max - min);
    return (
        <>
            <span
                aria-hidden
                data-heat={heat.toFixed(2)}
                className={styles.heat}
                style={{ "--heat": heat } as CSSProperties}
            />
            <span className={styles.heatValue}>{text}</span>
        </>
    );
}
