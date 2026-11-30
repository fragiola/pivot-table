"use client";

import {
    type BodyRow,
    type CellState,
    type FieldConfig,
    type GridCell,
    type HeaderCellState,
    PivotTable,
    type PivotTableDocumentJson,
    useGroupToggle,
    useOrderControl,
    usePivotTableState,
} from "@fragiola/pivot-table-react";
import {
    ArrowDownWideNarrow,
    ArrowUpNarrowWide,
    ChevronRight,
} from "lucide-react";
import { Clickable } from "#/components/atoms/clickable";
import { headerLabel, SALES_FIELDS, valueLabel } from "../_kit/fields";
import { formatValue, styleOf } from "../_kit/format";
import { SALES } from "../_kit/sales";
import * as styles from "./styles";

// Two kinds of order. By key: the months in the order of a fiscal year that starts in April, an
// explicit order of the field (`fields: [{ name: "month", order: [...] }]`); the years in natural
// order, newest first. By value: the months ranked by their revenue total. `useOrderControl` gives
// each button its state and its `order.set`.
const FISCAL_MONTHS = [4, 5, 6, 7, 8, 9, 10, 11, 12, 1, 2, 3];

const FIELDS: readonly FieldConfig[] = SALES_FIELDS.map((field) =>
    field.name === "month" ? { ...field, order: FISCAL_MONTHS } : field,
);

const CONFIG: PivotTableDocumentJson = {
    version: 1,
    rows: ["month"],
    cols: ["year"],
    values: [{ id: "revenue", aggregator: "sum", fields: ["revenue"] }],
    order: {
        rows: { by: "key", direction: "asc" },
        cols: { by: "key", direction: "desc" },
    },
};

export default function SortingAndOrders() {
    return (
        <PivotTable.Root
            defaultConfig={CONFIG}
            records={SALES}
            fields={FIELDS}
            className={styles.root}
        >
            <fieldset className={styles.toolbar} aria-label="Order the months">
                <OrderButton label="Fiscal year" />
                <OrderButton label="Revenue" valueId="revenue" />
            </fieldset>
            <div className={styles.frame}>
                <PivotTable.Table
                    aria-label="Revenue by month and year"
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

/**
 * Orders the rows its way (by key, or by a value's totals): pressed while they are, and pressed
 * again it turns the direction.
 */
function OrderButton({ label, valueId }: { label: string; valueId?: string }) {
    const { state, toggle } = useOrderControl("rows", { valueId });
    const Icon =
        state.direction === "desc" ? ArrowDownWideNarrow : ArrowUpNarrowWide;
    return (
        <Clickable.Button
            variant="outline"
            size="sm"
            aria-pressed={state.active}
            className={styles.orderButton}
            onClick={toggle}
        >
            {state.active && <Icon aria-hidden />}
            {label}
            {state.active &&
                (state.direction === "desc" ? ", descending" : ", ascending")}
        </Clickable.Button>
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
