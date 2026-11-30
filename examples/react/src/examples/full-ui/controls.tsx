"use client";

import {
    type Axis,
    useFieldFilter,
    useOrderControl,
    useValueControls,
} from "@fragiola/pivot-table-react";
import {
    ArrowDownAZ,
    ArrowUpZA,
    ChevronDown,
    Funnel,
    Sigma,
    Trash,
} from "lucide-react";
import { Clickable } from "#/components/atoms/clickable";
import { Input } from "#/components/atoms/fields";
import { Checkbox } from "#/components/ui/checkbox";
import { Field } from "#/components/ui/field";
import { Popover } from "#/components/ui/popover";
import { Select } from "#/components/ui/select";
import {
    AREA_LABELS,
    aggregatorLabel,
    fieldLabel,
    keyLabel,
    valueLabel,
} from "../_kit/fields";
import { numberFormat } from "../_kit/format";
import * as styles from "./styles";

// The controls the package does not render: a field's filter menu, a value's menu (its aggregator
// and field pickers), an axis' order. Each is Fragiola UI, wired by a part hook that gives its state and its
// commands.

/** A field's filter menu: its values with their counts, kept or left out, a search, "only". */
export function FilterMenu({ field }: { field: string }) {
    const { state, toggle, only, clear, setSearch } = useFieldFilter(field);
    const label = fieldLabel(field);
    return (
        <Popover.Root>
            <Popover.Trigger
                render={
                    <Clickable.Button
                        variant="icon"
                        shape="square"
                        size="xs"
                        aria-label={`Filter ${label}`}
                        data-filtered={state.filtered ? "" : undefined}
                        className={styles.filterButton}
                    />
                }
            >
                <Funnel aria-hidden className={styles.filterIcon} />
            </Popover.Trigger>
            <Popover.Content className={styles.filter}>
                <Popover.Title>{label}</Popover.Title>
                <Input
                    aria-label={`Search ${label}`}
                    placeholder="Search"
                    value={state.search}
                    onChange={(event) => setSearch(event.target.value)}
                />
                <ul className={styles.filterValues}>
                    {state.values.map(({ value, count, included }) => {
                        const name = keyLabel(field, value);
                        return (
                            <li
                                key={String(value)}
                                className={styles.filterValue}
                            >
                                <Field.ChoiceRoot>
                                    <Checkbox.Root
                                        checked={included}
                                        onCheckedChange={() => toggle(value)}
                                    >
                                        <Checkbox.Indicator />
                                    </Checkbox.Root>
                                    <Field.Label>
                                        {name}{" "}
                                        <span className={styles.count}>
                                            {numberFormat("integer").format(
                                                count,
                                            )}
                                        </span>
                                    </Field.Label>
                                </Field.ChoiceRoot>
                                <Clickable.Button
                                    variant="ghost"
                                    size="xs"
                                    aria-label={`Only ${name}`}
                                    onClick={() => only(value)}
                                >
                                    Only
                                </Clickable.Button>
                            </li>
                        );
                    })}
                </ul>
                <Clickable.Button
                    variant="outline"
                    size="sm"
                    disabled={!state.filtered}
                    onClick={clear}
                >
                    Show every {label.toLowerCase()}
                </Clickable.Button>
            </Popover.Content>
        </Popover.Root>
    );
}

/**
 * A value's chip: its label ("Sum of Revenue") opens a popover with its aggregator and the fields
 * it reads, as selects, and its remove button.
 */
export function ValueMenu({ valueId }: { valueId: string }) {
    const { state, setAggregator, setFields, remove } =
        useValueControls(valueId);
    const { value, aggregator } = state;
    if (!value) return null;
    const inputs = aggregator?.inputs ?? 0;
    const label = valueLabel(value);
    return (
        <Popover.Root>
            <Popover.Trigger className={styles.valueTrigger}>
                <Sigma aria-hidden />
                <span className={styles.label}>{label}</span>
                <ChevronDown aria-hidden />
            </Popover.Trigger>
            <Popover.Content className={styles.valueMenu}>
                <Popover.Title className={styles.menuTitle}>
                    {label}
                </Popover.Title>
                <div className={styles.valueField}>
                    <span aria-hidden className={styles.valueFieldLabel}>
                        Aggregator
                    </span>
                    <Select.Root
                        items={state.aggregators.map((each) => ({
                            value: each.id,
                            label: aggregatorLabel(each.id),
                        }))}
                        value={value.aggregator}
                        onValueChange={(next) => next && setAggregator(next)}
                    >
                        <Select.Trigger
                            aria-label="Aggregator"
                            className={styles.select}
                        >
                            <Select.Value />
                        </Select.Trigger>
                        <Select.Content>
                            {state.aggregators.map((each) => (
                                <Select.Item key={each.id} value={each.id}>
                                    {aggregatorLabel(each.id)}
                                </Select.Item>
                            ))}
                        </Select.Content>
                    </Select.Root>
                </div>
                {Array.from({ length: inputs }, (_, input) => {
                    const name = inputs > 1 ? `Field ${input + 1}` : "Field";
                    return (
                        // biome-ignore lint/suspicious/noArrayIndexKey: one select per input, in order
                        <div key={input} className={styles.valueField}>
                            <span
                                aria-hidden
                                className={styles.valueFieldLabel}
                            >
                                {name}
                            </span>
                            <Select.Root
                                items={state.fields.map((each) => ({
                                    value: each.name,
                                    label: fieldLabel(each.name),
                                }))}
                                value={value.fields[input] ?? null}
                                onValueChange={(next) => {
                                    if (!next) return;
                                    const fields = [...value.fields];
                                    fields[input] = next;
                                    setFields(fields);
                                }}
                            >
                                <Select.Trigger
                                    aria-label={name}
                                    className={styles.select}
                                >
                                    <Select.Value />
                                </Select.Trigger>
                                <Select.Content>
                                    {state.fields.map((each) => (
                                        <Select.Item
                                            key={each.name}
                                            value={each.name}
                                        >
                                            {fieldLabel(each.name)}
                                        </Select.Item>
                                    ))}
                                </Select.Content>
                            </Select.Root>
                        </div>
                    );
                })}
                <Clickable.Button
                    variant="outline"
                    size="sm"
                    className={styles.remove}
                    onClick={remove}
                >
                    <Trash aria-hidden />
                    Remove value
                </Clickable.Button>
            </Popover.Content>
        </Popover.Root>
    );
}

/** An axis' key order, A to Z or Z to A: its name says the order now, a click turns it. */
export function AxisOrder({ axis }: { axis: Axis }) {
    const { state, toggle } = useOrderControl(axis);
    const descending = state.direction === "desc";
    const area = AREA_LABELS[axis];
    return (
        <Clickable.Button
            variant="icon"
            shape="square"
            size="sm"
            aria-label={`Order ${area.toLowerCase()} ${descending ? "Z to A" : "A to Z"}`}
            className={styles.order}
            onClick={toggle}
        >
            {descending ? (
                <ArrowUpZA aria-hidden className={styles.orderIcon} />
            ) : (
                <ArrowDownAZ aria-hidden className={styles.orderIcon} />
            )}
        </Clickable.Button>
    );
}
