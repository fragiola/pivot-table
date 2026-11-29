// From Query Builder (fragiola/query-builder, packages/core/src/commands/batch.ts), same author and
// licence. A batch: several commands as one atomic step, all or nothing, one event. Each runs
// through the middleware chain, on what the previous ones left.
import type { JsonValue } from "../schema/json-schema";
import { arr, id, json, obj } from "../schema/schema-builders";
import { defineCommand, ok } from "./define";

/** A command as JSON: `{ command, payload }` (a batch's, or `dispatch`'s untrusted input). */
export const envelopeSchema = obj({ command: id(), payload: json() }, [
    "payload",
]);

export const batch = defineCommand({
    name: "batch",
    description:
        "Runs several commands as one atomic step: all or nothing, one event. Each sees what the previous ones did.",
    payloadSchema: obj({ commands: arr(envelopeSchema) }),
    resultSchema: obj({ results: arr(json()) }),
    reduce(payload, core) {
        const results: JsonValue[] = [];
        for (const [
            i,
            { command, payload: inner },
        ] of payload.commands.entries()) {
            const result = core.runInner(command, inner, `/commands/${i}`);
            if (!result.ok) return result;
            results.push(result.value as JsonValue);
        }
        return ok({ results });
    },
});
