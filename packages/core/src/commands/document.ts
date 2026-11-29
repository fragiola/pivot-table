// Replaces the whole configuration (D1): what a controlled adapter root runs when the app gives it
// a document (`config`). The document is loaded as `createPivotTableModel` loads one (its shape,
// then the rules a schema cannot say, defaults filled, missing value ids generated), and every
// top-level part equal to the current one keeps the current one, so a document that changes one
// filter regroups and nothing else, and the same document again is no change (no event).
import { loadPivotTable } from "../document/load-pivot-table";
import { pivotTableSchema } from "../document/pivot-table-schema";
import type { PivotTableDocument } from "../document/pivot-table-types";
import { arr, id, obj } from "../schema/schema-builders";
import { defineCommand, fail, ok, setDocument } from "./define";

export const documentSet = defineCommand({
    name: "document.set",
    description:
        "Replaces the whole configuration with a pivot table document (rows, columns, values, filters, orders, collapsed groups, totals, layout), checked as a loaded one; the records stay.",
    payloadSchema: obj({ document: pivotTableSchema }),
    resultSchema: obj({ valueIds: arr(id()) }),
    reduce(payload, core) {
        const loaded = loadPivotTable(payload.document, core.rules, (taken) => {
            let next: string;
            do next = core.createId();
            while (taken.has(next));
            return next;
        });
        const [first] = loaded.issues;
        if (first) {
            const issues = loaded.issues.map((issue) => ({
                ...issue,
                path: `/document${issue.path}`,
            }));
            return fail(
                "invalid_payload",
                `/document${first.path} ${first.message}`,
                `/document${first.path}`,
                issues,
            );
        }
        const current = core.store.state.document;
        const next: Partial<Record<keyof PivotTableDocument, unknown>> = {};
        for (const key of Object.keys(
            loaded.document,
        ) as (keyof PivotTableDocument)[]) {
            const value = loaded.document[key];
            // the documents are small JSON: equal parts keep the current one (and its stages)
            next[key] =
                JSON.stringify(value) === JSON.stringify(current[key])
                    ? current[key]
                    : value;
        }
        setDocument(core, next as Partial<PivotTableDocument>);
        return ok({
            valueIds: core.store.state.document.values.map((value) => value.id),
        });
    },
});
