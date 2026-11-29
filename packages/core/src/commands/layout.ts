// How the table is laid out (D3): each axis' order, the totals shown, the row headers' layout.
// None of them regroups or aggregates: an order only orders, the others only flatten.
import {
    axisSchema,
    orderSchema,
    rowLayoutSchema,
} from "../document/pivot-table-schema";
import { bool, obj } from "../schema/schema-builders";
import { freeze } from "../state/store";
import { defineCommand, fail, ok, setDocument, withAxis } from "./define";

export const orderSet = defineCommand({
    name: "order.set",
    description:
        "Orders an axis' groups by key (natural order, or the field's own) or by a value's totals, ascending or descending.",
    payloadSchema: obj({ axis: axisSchema, order: orderSchema }),
    resultSchema: obj({ axis: axisSchema }),
    reduce({ axis, order }, core) {
        const doc = core.store.state.document;
        if (
            order.by === "value" &&
            !doc.values.some((value) => value.id === order.valueId)
        ) {
            return fail(
                "not_found",
                `no value "${order.valueId}"`,
                "/order/valueId",
            );
        }
        const current = doc.order[axis];
        const same =
            current.by === order.by &&
            current.direction === order.direction &&
            (current.by === "key" ||
                (order.by === "value" && current.valueId === order.valueId));
        if (!same) {
            setDocument(core, {
                order: withAxis(doc.order, axis, freeze({ ...order })),
            });
        }
        return ok({ axis });
    },
});

const totalsSchema = obj({ rows: bool(), cols: bool(), subtotals: bool() });

export const totalsSet = defineCommand({
    name: "totals.set",
    description:
        "Shows or hides the grand total row (`rows`), the grand total column (`cols`) and the groups' subtotals (`subtotals`); the fields not given stay.",
    payloadSchema: obj({ rows: bool(), cols: bool(), subtotals: bool() }, [
        "rows",
        "cols",
        "subtotals",
    ]),
    resultSchema: totalsSchema,
    reduce(payload, core) {
        const { totals } = core.store.state.document;
        const next = { ...totals, ...payload };
        const changed = (["rows", "cols", "subtotals"] as const).some(
            (key) => next[key] !== totals[key],
        );
        if (changed) setDocument(core, { totals: freeze(next) });
        return ok(changed ? next : { ...totals });
    },
});

export const layoutSet = defineCommand({
    name: "layout.set",
    description:
        "Lays the row headers out as one tree column (`compact`, a treegrid) or one column per field (`tabular`).",
    payloadSchema: obj({ rowLayout: rowLayoutSchema }),
    resultSchema: obj({ rowLayout: rowLayoutSchema }),
    reduce({ rowLayout }, core) {
        setDocument(core, { rowLayout });
        return ok({ rowLayout });
    },
});
