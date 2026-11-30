"use client";

import {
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
import { ChevronRight, Redo2, Undo2 } from "lucide-react";
import { useEffect, useState, useSyncExternalStore } from "react";
import { Clickable } from "#/components/atoms/clickable";
import { Field } from "#/components/ui/field";
import { SegmentedControl } from "#/components/ui/segmented-control";
import { Switch } from "#/components/ui/switch";
import { headerLabel, SALES_FIELDS, valueLabel } from "../_kit/fields";
import { formatValue, styleOf } from "../_kit/format";
import { SALES } from "../_kit/sales";
import { UndoHistory } from "../_kit/undo";
import * as styles from "./styles";

// Undo and redo over the command bus, as app code (`_kit/undo.ts`): every change of the
// configuration is a step (a group collapsed, the layout, the subtotals), and undo puts the
// configuration before it back with `document.set`. The controls read the configuration from the
// model (`usePivotTableState`), so an undo moves them too. Ctrl+Z and Ctrl+Shift+Z work in the
// table.
const CONFIG: PivotTableDocumentJson = {
    version: 1,
    rows: ["category", "product"],
    cols: ["year"],
    values: [{ id: "units", aggregator: "sum", fields: ["units"] }],
};

const LAYOUTS = [
    { value: "compact", label: "Compact" },
    { value: "tabular", label: "Tabular" },
] as const;

export default function UndoRedo() {
    const [model] = useState(() =>
        createPivotTableModel(CONFIG, { records: SALES, fields: SALES_FIELDS }),
    );
    const [history] = useState(() => new UndoHistory(model));
    useEffect(() => history.dispose, [history]);
    const steps = useSyncExternalStore(history.subscribe, history.getSnapshot);
    const config = usePivotTableState((each) => each.get("pivot-table-json"), {
        model,
    });
    return (
        <PivotTable.Root
            model={model}
            className={styles.root}
            onKeyDown={(event) => {
                if (
                    !(event.ctrlKey || event.metaKey) ||
                    event.key.toLowerCase() !== "z"
                ) {
                    return;
                }
                event.preventDefault();
                if (event.shiftKey) history.redo();
                else history.undo();
            }}
        >
            <div className={styles.toolbar}>
                <Clickable.Button
                    variant="outline"
                    size="sm"
                    disabled={!steps.canUndo}
                    onClick={() => history.undo()}
                >
                    <Undo2 aria-hidden />
                    Undo
                </Clickable.Button>
                <Clickable.Button
                    variant="outline"
                    size="sm"
                    disabled={!steps.canRedo}
                    onClick={() => history.redo()}
                >
                    <Redo2 aria-hidden />
                    Redo
                </Clickable.Button>
                <SegmentedControl.Root
                    aria-label="Row layout"
                    value={config.rowLayout}
                    onValueChange={(value) => {
                        if (value === "compact" || value === "tabular") {
                            model.run("layout.set", { rowLayout: value });
                        }
                    }}
                >
                    {LAYOUTS.map((each) => (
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
                <Field.ChoiceRoot>
                    <Switch.Root
                        checked={config.totals.subtotals}
                        onCheckedChange={(checked) =>
                            model.run("totals.set", { subtotals: checked })
                        }
                    >
                        <Switch.Thumb />
                    </Switch.Root>
                    <Field.Label>Subtotals</Field.Label>
                </Field.ChoiceRoot>
            </div>
            <p role="status" data-testid="undo-steps" className={styles.status}>
                {steps.undoSteps.length === 0
                    ? "Nothing to undo."
                    : `${steps.undoSteps.length} ${steps.undoSteps.length === 1 ? "step" : "steps"} to undo.`}
            </p>
            <div className={styles.frame}>
                <PivotTable.Table
                    aria-label="Units by category, product and year"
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
