// Replaces the records (D2): one event, the envelope validated and each record's shape checked,
// never a walk of every value. The document stays: its filters and collapsed groups are values,
// so they apply to the new records.
import { normalizeRecords } from "../fields/normalize-records";
import { arr, index, json, obj } from "../schema/schema-builders";
import { freeze } from "../state/store";
import { defineCommand, fail, ok } from "./define";

export const recordsSet = defineCommand({
    name: "records.set",
    description:
        "Replaces the records the table is computed over: objects, or arrays whose first row is the header. The configuration stays.",
    payloadSchema: obj({ records: arr(json()) }),
    resultSchema: obj({ count: index() }),
    reduce({ records }, core) {
        const normalized = normalizeRecords(records, "/records");
        if (normalized.issue) {
            return fail(
                "invalid_payload",
                `${normalized.issue.path} ${normalized.issue.message}`,
                normalized.issue.path,
                [normalized.issue],
            );
        }
        core.store.state = freeze({
            ...core.store.state,
            records: normalized.records,
        });
        return ok({ count: normalized.records.length });
    },
});
