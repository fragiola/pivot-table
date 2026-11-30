"use client";

import {
    type BodyRow,
    type CellState,
    type GridCell,
    type HeaderCellState,
    PivotTable,
    type PivotTableDocument,
    type PivotTableDocumentJson,
    useGroupToggle,
    usePivotTableState,
} from "@fragiola/pivot-table-react";
import { ChevronRight, RotateCcw } from "lucide-react";
import { useState } from "react";
import { Clickable } from "#/components/atoms/clickable";
import { Field } from "#/components/ui/field";
import { Select } from "#/components/ui/select";
import {
    fieldLabel,
    headerLabel,
    SALES_FIELDS,
    valueLabel,
} from "../_kit/fields";
import { formatValue, styleOf } from "../_kit/format";
import { forgetConfig, restoreConfig, saveConfig } from "../_kit/persist";
import { SALES } from "../_kit/sales";
import * as styles from "./styles";

// A controlled pivot table: the app holds the configuration (`config`), hears every change the
// table makes to it (`onConfigChange`: a group collapsed, an order) and changes it itself (the
// rows' field). It saves each one in this browser's storage and restores it on the next visit
// (`_kit/persist.ts`); Reset forgets it.
const DEFAULT: PivotTableDocumentJson = {
    version: 1,
    rows: ["region", "country"],
    cols: ["year"],
    values: [{ id: "revenue", aggregator: "sum", fields: ["revenue"] }],
};

const KEY = "fragiola-pivot-table:controlled-and-persistence";

const ROW_FIELDS = ["region", "category", "channel"] as const;

type Config = PivotTableDocumentJson | PivotTableDocument;

export default function ControlledAndPersistence() {
    const [config, setConfig] = useState<Config>(
        () => restoreConfig(KEY) ?? DEFAULT,
    );
    const change = (next: Config) => {
        setConfig(next);
        saveConfig(KEY, next);
    };
    const first = config.rows?.[0] ?? "region";
    return (
        <PivotTable.Root
            config={config}
            onConfigChange={change}
            records={SALES}
            fields={SALES_FIELDS}
            className={styles.root}
        >
            <div className={styles.toolbar}>
                <Field.Root>
                    <Field.Label>Rows by</Field.Label>
                    <Select.Root
                        items={ROW_FIELDS.map((field) => ({
                            value: field,
                            label: fieldLabel(field),
                        }))}
                        value={first}
                        onValueChange={(field) => {
                            if (!field) return;
                            const second =
                                field === "region" ? ["country"] : ["product"];
                            change({
                                ...config,
                                rows: [field, ...second],
                                collapsed: { rows: [], cols: [] },
                            });
                        }}
                    >
                        <Select.Trigger className={styles.select}>
                            <Select.Value />
                        </Select.Trigger>
                        <Select.Content>
                            {ROW_FIELDS.map((field) => (
                                <Select.Item key={field} value={field}>
                                    {fieldLabel(field)}
                                </Select.Item>
                            ))}
                        </Select.Content>
                    </Select.Root>
                </Field.Root>
                <Clickable.Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                        forgetConfig(KEY);
                        setConfig(DEFAULT);
                    }}
                >
                    <RotateCcw aria-hidden />
                    Reset
                </Clickable.Button>
            </div>
            <p className={styles.status}>
                Collapse a group or pick the rows: the change is saved in this
                browser, and comes back when you reload.
            </p>
            <div className={styles.frame}>
                <PivotTable.Table
                    aria-label="Revenue by the chosen rows and year"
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
