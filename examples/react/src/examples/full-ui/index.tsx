"use client";

import {
    type Announcement,
    type AreaName,
    type AreaState,
    type BodyRow,
    type CellState,
    createPivotTableModel,
    type GridCell,
    type HeaderCellState,
    PivotTable,
    type PivotTableDocumentJson,
    type RenderedProps,
    useGroupToggle,
    usePivotTableState,
} from "@fragiola/pivot-table-react";
import {
    DragPreview,
    type DragPreviewState,
    DropIndicator,
    dragAndDrop,
} from "@fragiola/pivot-table-react/drag-and-drop";
import {
    Calendar,
    ChevronRight,
    Columns3,
    GripVertical,
    Hash,
    List,
    Rows3,
    Sigma,
    Type,
} from "lucide-react";
import { type ComponentType, useState } from "react";
import { announcementText } from "../_kit/announce";
import {
    AREA_LABELS,
    type FieldKind,
    fieldKind,
    fieldLabel,
    headerLabel,
    SALES_FIELDS,
    valueLabel,
} from "../_kit/fields";
import { formatValue, styleOf } from "../_kit/format";
import { SALES } from "../_kit/sales";
import { AxisOrder, FilterMenu, ValueMenu } from "./controls";
import * as styles from "./styles";

// The whole pivot table UI, assembled from the parts: one builder where the field list's areas
// frame the table (the fields aside, the columns above it, the rows beside it, the values where
// they meet), whose fields drag between them (`dragAndDrop()`: the pointer, with a chip following
// it, or Space, the arrows and Enter on a field), each field's filter menu, each value's
// aggregator and fields, each axis' order, and a live region that says what happened in the app's
// words. The package renders none of these controls: the part hooks give their state and their
// commands.
const CONFIG: PivotTableDocumentJson = {
    version: 1,
    rows: ["region"],
    cols: ["year"],
    values: [{ id: "revenue", aggregator: "sum", fields: ["revenue"] }],
};

const FEATURES = [dragAndDrop()];

const AREAS: readonly AreaName[] = ["unused", "values", "cols", "rows"];

const AREA_ICONS: Record<AreaName, ComponentType<{ "aria-hidden": true }>> = {
    unused: List,
    rows: Rows3,
    cols: Columns3,
    values: Sigma,
};

const KIND_ICONS: Record<FieldKind, ComponentType<{ className: string }>> = {
    number: Hash,
    text: Type,
    date: Calendar,
};

/** What an empty zone says. */
const HINTS: Record<AreaName, string> = {
    unused: "Drag fields here",
    rows: "Drag fields here",
    cols: "Drag fields here",
    values: "Drop a field to add a value",
};

export default function FullUi() {
    const [model] = useState(() =>
        createPivotTableModel(CONFIG, {
            records: SALES,
            fields: SALES_FIELDS,
            features: FEATURES,
        }),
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
            <p id="full-ui-help" className={styles.srOnly}>
                Press Space to move a field, the arrow keys to choose its place,
                Enter to drop it.
            </p>
            <div className={styles.builder}>
                <PivotTable.Areas className={styles.areas}>
                    {AREAS.map((area) => (
                        <PivotTable.Area
                            key={area}
                            area={area}
                            aria-labelledby={`full-ui-${area}`}
                            className={styles.zone(area)}
                            render={renderArea}
                        >
                            {area === "values" ? renderValueItem : renderField}
                        </PivotTable.Area>
                    ))}
                </PivotTable.Areas>
                <div className={styles.tableCell}>
                    <PivotTable.Table
                        aria-label="Sales"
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
            </div>
            <DragPreview className={styles.preview} render={renderPreview} />
            <p role="status" className={styles.srOnly}>
                {message}
            </p>
        </PivotTable.Root>
    );
}

/**
 * A zone: the area's element (a named group of fields) is the whole zone, so a drag drops on any
 * of it. Its title (and its axis' order), its items or a hint when it has none, and the line where
 * a drag would drop (the fields aside have no order: the zone's frame is enough).
 */
function renderArea(props: RenderedProps, state: AreaState) {
    const { area, empty } = state;
    const Icon = AREA_ICONS[area];
    return (
        <fieldset {...props}>
            <div className={styles.zoneHead}>
                <h3 id={`full-ui-${area}`} className={styles.zoneTitle}>
                    <Icon aria-hidden />
                    {AREA_LABELS[area]}
                </h3>
                {(area === "rows" || area === "cols") && (
                    <AxisOrder axis={area} />
                )}
            </div>
            <div className={styles.zoneItems(area)}>
                {props.children}
                {empty && <p className={styles.hint}>{HINTS[area]}</p>}
            </div>
            {area !== "unused" && !empty && (
                <DropIndicator className={styles.dropLine} />
            )}
        </fieldset>
    );
}

/** A field's chip: its grip, its kind, its label. */
function FieldChip({ field }: { field: string }) {
    const Kind = KIND_ICONS[fieldKind(field)];
    return (
        <>
            <GripVertical aria-hidden className={styles.grip} />
            <Kind aria-hidden className={styles.kind} />
            <span className={styles.label}>{fieldLabel(field)}</span>
        </>
    );
}

function renderField(name: string) {
    return (
        <PivotTable.Field
            field={name}
            aria-describedby="full-ui-help"
            className={styles.field}
        >
            <FieldChip field={name} />
            <FilterMenu field={name} />
        </PivotTable.Field>
    );
}

/** The chip following the pointer, the field's. */
function renderPreview(props: RenderedProps, state: DragPreviewState) {
    return (
        <div {...props}>
            <FieldChip field={state.field} />
        </div>
    );
}

function renderValueItem(valueId: string) {
    return (
        <PivotTable.Value valueId={valueId} className={styles.value}>
            <ValueMenu valueId={valueId} />
        </PivotTable.Value>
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
