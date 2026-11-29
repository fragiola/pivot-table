// The values of the table (D3): an aggregator over 0, 1 or 2 input fields, added, removed, changed
// and reordered. An unknown aggregator, a wrong number of input fields, a hidden field or one not
// allowed in the values is refused. Changing a value's aggregator keeps its first fields when the
// new one reads fewer, and is refused when it reads more.
import { valueRefusal } from "../document/document-rules";
import { KEY_ORDER } from "../document/load-pivot-table";
import {
    axisSchema,
    fieldName,
    optionsSchema,
} from "../document/pivot-table-schema";
import type { Order, Value } from "../document/pivot-table-types";
import { arr, id, index, obj } from "../schema/schema-builders";
import { freeze } from "../state/store";
import type { ModelCore } from "./define";
import { defineCommand, fail, ok, setDocument, unknownField } from "./define";

const valueResult = obj({ valueId: id() });

/** The value with this id, and where it is, or a `not_found` failure. */
function find(core: ModelCore, valueId: string) {
    const { values } = core.store.state.document;
    const at = values.findIndex((value) => value.id === valueId);
    return at < 0
        ? { failure: fail("not_found", `no value "${valueId}"`, "/valueId") }
        : { at, value: values[at] as Value, values };
}

/** Why a value may not be (`not_found` for an unknown field, `refused` for a rule). */
function check(core: ModelCore, aggregator: string, fields: readonly string[]) {
    for (const [i, field] of fields.entries()) {
        const missing = unknownField(core, field, `/fields/${i}`);
        if (missing) return missing;
    }
    const refusal = valueRefusal(core.rules, aggregator, fields);
    return refusal ? fail("refused", refusal) : undefined;
}

/** The values with `value` in place of the one at `at`. */
function replaced(values: readonly Value[], at: number, value: Value) {
    const next = values.slice();
    next[at] = freeze(value);
    return freeze(next);
}

export const valueAdd = defineCommand({
    name: "value.add",
    description:
        "Adds a value: an aggregator (`count`, `sum`, an app's own) over as many input fields as it reads, at an index of the values (the end by default). Returns the new value's id.",
    payloadSchema: obj(
        {
            aggregator: id(),
            fields: arr(fieldName()),
            index: index(),
            id: id(),
            options: optionsSchema,
        },
        ["index", "id", "options"],
    ),
    resultSchema: valueResult,
    reduce(payload, core) {
        const failure = check(core, payload.aggregator, payload.fields);
        if (failure) return failure;
        const { values } = core.store.state.document;
        if (
            payload.id !== undefined &&
            values.some((v) => v.id === payload.id)
        ) {
            return fail("refused", `the id "${payload.id}" is taken`, "/id");
        }
        const valueId = payload.id ?? core.createId();
        const next = values.slice();
        next.splice(
            payload.index ?? next.length,
            0,
            freeze({
                id: valueId,
                aggregator: payload.aggregator,
                fields: freeze([...payload.fields]),
                ...(payload.options && {
                    options: freeze(structuredClone(payload.options)),
                }),
            }),
        );
        setDocument(core, { values: freeze(next) });
        return ok({ valueId });
    },
});

export const valueRemove = defineCommand({
    name: "value.remove",
    description:
        "Removes a value. An axis ordered by it goes back to its key order, in the same direction.",
    payloadSchema: obj({ valueId: id() }),
    resultSchema: valueResult,
    reduce({ valueId }, core) {
        const found = find(core, valueId);
        if (found.failure) return found.failure;
        const { order } = core.store.state.document;
        const keyOrder = (each: Order): Order =>
            each.by === "value" && each.valueId === valueId
                ? each.direction === "asc"
                    ? KEY_ORDER
                    : freeze({ by: "key", direction: each.direction })
                : each;
        const rows = keyOrder(order.rows);
        const cols = keyOrder(order.cols);
        setDocument(core, {
            values: freeze(
                found.values.filter((value) => value.id !== valueId),
            ),
            order:
                rows === order.rows && cols === order.cols
                    ? order
                    : freeze({ rows, cols }),
        });
        return ok({ valueId });
    },
});

export const valueSetAggregator = defineCommand({
    name: "value.set-aggregator",
    description:
        "Changes a value's aggregator (and its options). The value keeps its first input fields when the new aggregator reads fewer; one that reads more than the value has is refused.",
    payloadSchema: obj(
        { valueId: id(), aggregator: id(), options: optionsSchema },
        ["options"],
    ),
    resultSchema: valueResult,
    reduce({ valueId, aggregator, options }, core) {
        const found = find(core, valueId);
        if (found.failure) return found.failure;
        const { value } = found;
        const inputs = core.rules.aggregators.get(aggregator)?.inputs;
        const fields =
            inputs === undefined ? value.fields : value.fields.slice(0, inputs);
        const failure = check(core, aggregator, fields);
        if (failure) return failure;
        if (
            aggregator === value.aggregator &&
            fields.length === value.fields.length &&
            options === undefined
        ) {
            return ok({ valueId });
        }
        setDocument(core, {
            values: replaced(found.values, found.at, {
                id: valueId,
                aggregator,
                fields:
                    fields.length === value.fields.length
                        ? value.fields
                        : freeze(fields),
                ...(options && { options: freeze(structuredClone(options)) }),
            }),
        });
        return ok({ valueId });
    },
});

export const valueSetFields = defineCommand({
    name: "value.set-fields",
    description:
        "Sets a value's input fields: as many as its aggregator reads.",
    payloadSchema: obj({ valueId: id(), fields: arr(fieldName()) }),
    resultSchema: valueResult,
    reduce({ valueId, fields }, core) {
        const found = find(core, valueId);
        if (found.failure) return found.failure;
        const { value } = found;
        const failure = check(core, value.aggregator, fields);
        if (failure) return failure;
        if (fields.every((field, i) => field === value.fields[i])) {
            return ok({ valueId });
        }
        setDocument(core, {
            values: replaced(found.values, found.at, {
                ...value,
                fields: freeze([...fields]),
            }),
        });
        return ok({ valueId });
    },
});

export const valueMove = defineCommand({
    name: "value.move",
    description:
        "Moves a value to an index of the values (its index once moved, at most the last).",
    payloadSchema: obj({ valueId: id(), index: index() }),
    resultSchema: valueResult,
    reduce({ valueId, index: to }, core) {
        const found = find(core, valueId);
        if (found.failure) return found.failure;
        const next = found.values.slice();
        next.splice(found.at, 1);
        next.splice(Math.min(to, next.length), 0, found.value);
        if (next.every((value, i) => value === found.values[i])) {
            return ok({ valueId });
        }
        setDocument(core, { values: freeze(next) });
        return ok({ valueId });
    },
});

export const valuesSetAxis = defineCommand({
    name: "values.set-axis",
    description:
        "Lays the values along the columns (the default) or the rows, when there are several.",
    payloadSchema: obj({ axis: axisSchema }),
    resultSchema: obj({ axis: axisSchema }),
    reduce({ axis }, core) {
        setDocument(core, { valuesAxis: axis });
        return ok({ axis });
    },
});
