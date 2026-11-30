"use client";

import {
    type Announcement,
    type AreaName,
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
    DropIndicator,
    dragAndDrop,
} from "@fragiola/pivot-table-react/drag-and-drop";
import { ChevronRight, GripVertical } from "lucide-react";
import { useState } from "react";
import { announcementText } from "../_kit/announce";
import {
    AREA_LABELS,
    fieldLabel,
    headerLabel,
    SALES_FIELDS,
    valueLabel,
} from "../_kit/fields";
import { formatValue, styleOf } from "../_kit/format";
import { SALES } from "../_kit/sales";
import { AxisOrder, FilterMenu, ValueControls } from "./controls";
import { placeDropLine } from "./drop-line";
import * as styles from "./styles";

// The whole pivot table UI, assembled from the parts: the field list's four areas, whose fields
// drag between them (`dragAndDrop()`: the pointer, or Space, the arrows and Enter on a field),
// each field's filter menu, each value's aggregator and fields, each axis' order, and a live region
// that says what happened in the app's words. The package renders none of these controls: the
// part hooks give their state and their commands.
const CONFIG: PivotTableDocumentJson = {
    version: 1,
    rows: ["region"],
    cols: ["year"],
    values: [{ id: "revenue", aggregator: "sum", fields: ["revenue"] }],
};

const FEATURES = [dragAndDrop()];

const AREAS: readonly AreaName[] = ["unused", "rows", "cols", "values"];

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
            <PivotTable.Areas className={styles.areas}>
                {AREAS.map((area) => (
                    <section
                        key={area}
                        aria-labelledby={`full-ui-${area}`}
                        className={styles.areaPanel}
                    >
                        <div className={styles.areaHeading}>
                            <h3
                                id={`full-ui-${area}`}
                                className={styles.areaTitle}
                            >
                                {AREA_LABELS[area]}
                            </h3>
                            {(area === "rows" || area === "cols") && (
                                <AxisOrder axis={area} />
                            )}
                        </div>
                        <PivotTable.Area
                            area={area}
                            aria-label={AREA_LABELS[area]}
                            className={styles.area}
                            render={renderArea}
                        >
                            {area === "values" ? renderValueItem : renderField}
                        </PivotTable.Area>
                    </section>
                ))}
            </PivotTable.Areas>
            <div className={styles.frame}>
                <PivotTable.Table aria-label="Sales" className={styles.table}>
                    <PivotTable.Head>
                        <PivotTable.Cols>{renderHeadRow}</PivotTable.Cols>
                    </PivotTable.Head>
                    <PivotTable.Body>
                        <PivotTable.Rows>{renderBodyRow}</PivotTable.Rows>
                    </PivotTable.Body>
                </PivotTable.Table>
            </div>
            <p role="status" className={styles.srOnly}>
                {message}
            </p>
        </PivotTable.Root>
    );
}

/** An area's element (a named group of fields), its items, and the line where a drag would drop. */
function renderArea(props: RenderedProps) {
    return (
        <fieldset {...props}>
            {props.children}
            <DropIndicator
                className={styles.dropLine}
                render={(line, state) => (
                    <div
                        {...line}
                        ref={(element) => {
                            line.ref(element);
                            placeDropLine(element, state.index);
                        }}
                    />
                )}
            />
        </fieldset>
    );
}

function renderField(name: string) {
    return (
        <PivotTable.Field
            field={name}
            aria-describedby="full-ui-help"
            className={styles.field}
        >
            <GripVertical aria-hidden className={styles.grip} />
            {fieldLabel(name)}
            <FilterMenu field={name} />
        </PivotTable.Field>
    );
}

function renderValueItem(valueId: string) {
    return (
        <PivotTable.Value valueId={valueId} className={styles.value}>
            <ValueControls valueId={valueId} />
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
