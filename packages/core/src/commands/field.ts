// A field between the areas (D3): onto the rows or the columns at an index, or out of both. A
// field is on one axis at most, never in an area it does not allow, never when hidden. An axis
// whose fields change keeps a collapsed group only while the fields above it stay the same.
import { areaRefusal } from "../document/document-rules";
import { fieldName } from "../document/pivot-table-schema";
import type { KeyPath } from "../document/pivot-table-types";
import { index, obj, oneOf } from "../schema/schema-builders";
import { freeze } from "../state/store";
import { defineCommand, fail, ok, setDocument, unknownField } from "./define";

/** The collapsed groups an axis keeps when its fields go from `before` to `after`. */
export function keptCollapsed(
    keys: readonly KeyPath[],
    before: readonly string[],
    after: readonly string[],
): readonly KeyPath[] {
    const kept = keys.filter(
        (key) =>
            key.length < after.length &&
            before.slice(0, key.length).every((field, i) => after[i] === field),
    );
    return kept.length === keys.length ? keys : freeze(kept);
}

export const fieldMove = defineCommand({
    name: "field.move",
    description:
        "Moves a field onto the rows or the columns at an index (the end by default), or out of both (`unused`). A field is on one axis at most; a hidden field, or one not allowed in that area, is refused.",
    payloadSchema: obj({
        field: fieldName(),
        to: obj({ area: oneOf("rows", "cols", "unused"), index: index() }, [
            "index",
        ]),
    }),
    resultSchema: obj({ field: fieldName() }),
    reduce({ field, to }, core) {
        const missing = unknownField(core, field, "/field");
        if (missing) return missing;
        if (to.area !== "unused") {
            const refusal = areaRefusal(core.rules, field, to.area);
            if (refusal) return fail("refused", refusal, "/to/area");
        }
        const doc = core.store.state.document;
        const next = { rows: doc.rows, cols: doc.cols };
        for (const axis of ["rows", "cols"] as const) {
            const without = next[axis].filter((each) => each !== field);
            if (to.area === axis) {
                without.splice(to.index ?? without.length, 0, field);
            }
            if (
                without.length !== next[axis].length ||
                without.some((each, i) => each !== next[axis][i])
            ) {
                next[axis] = freeze(without);
            }
        }
        const collapsed = {
            rows: keptCollapsed(doc.collapsed.rows, doc.rows, next.rows),
            cols: keptCollapsed(doc.collapsed.cols, doc.cols, next.cols),
        };
        setDocument(core, {
            ...next,
            collapsed:
                collapsed.rows === doc.collapsed.rows &&
                collapsed.cols === doc.collapsed.cols
                    ? doc.collapsed
                    : freeze(collapsed),
        });
        return ok({ field });
    },
});
