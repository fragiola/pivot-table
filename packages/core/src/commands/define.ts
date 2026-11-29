// A command's definition: its name, its description (for an assistant choosing a tool), the JSON
// Schemas of its payload and result, and its reducer, which writes the store or says why not.
// Shaped like Query Builder's (fragiola/query-builder, packages/core/src/commands/define.ts), same
// author and licence.
import type { Computation } from "../compute/computation";
import type { Rules } from "../document/document-rules";
import type { PivotTableDocument } from "../document/pivot-table-types";
import type { JsonSchema, ValidationIssue } from "../schema/json-schema";
import type { Store } from "../state/store";
import { freeze } from "../state/store";
import type {
    CommandError,
    CommandErrorCode,
    CommandName,
    CommandResult,
    PayloadOf,
    ResultOf,
} from "./command-types";

/** What a reducer reads and writes: the model's live state, its rules and its computation. */
export interface ModelCore {
    readonly store: Store;
    readonly rules: Rules;
    /** the stages over the live state (a command reads the groups it collapses) */
    readonly computation: Computation;
    /** a new value's id: never one the document has */
    readonly createId: () => string;
    /** runs a command inside the running one (a batch's), through the middleware chain */
    readonly runInner: (
        command: string,
        payload: unknown,
        path: string,
    ) => CommandResult;
}

/** A command of the catalogue. */
export interface CommandDefinition<C extends CommandName = CommandName> {
    readonly name: C;
    readonly description: string;
    readonly payloadSchema: JsonSchema;
    readonly resultSchema: JsonSchema;
    readonly reduce: (
        payload: PayloadOf<C>,
        core: ModelCore,
    ) => CommandResult<ResultOf<C>>;
}

/** A command's success. */
export const ok = <V>(value: V) => ({ ok: true, value }) as const;

/** A command's failure. */
export function fail(
    code: CommandErrorCode,
    message: string,
    path?: string,
    issues?: readonly ValidationIssue[],
): { readonly ok: false; readonly error: CommandError } {
    return {
        ok: false,
        error: {
            code,
            message,
            ...(path && { path }),
            ...(issues && { issues }),
        },
    };
}

/** Declares a command; its schemas keep their literal types for the type tests. */
export const defineCommand = <
    C extends CommandName,
    const P extends JsonSchema,
    const R extends JsonSchema,
>(
    definition: Omit<CommandDefinition<C>, "payloadSchema" | "resultSchema"> & {
        readonly payloadSchema: P;
        readonly resultSchema: R;
    },
) => freeze(definition);

/**
 * Writes some of the document's fields: a new frozen document and state, unless every field given
 * is the one the document has (nothing changed, no event).
 */
export function setDocument(
    core: ModelCore,
    fields: Partial<PivotTableDocument>,
): void {
    const { state } = core.store;
    const doc = state.document;
    const changed = (Object.keys(fields) as (keyof PivotTableDocument)[]).some(
        (key) => fields[key] !== doc[key],
    );
    if (changed) {
        core.store.state = freeze({
            ...state,
            document: freeze({ ...doc, ...fields }),
        });
    }
}

/** Whether `field` is one the model knows: configured, or held by the records. */
export const knownField = (core: ModelCore, field: string): boolean =>
    core.rules.fields.has(field) || core.computation.index().fields.has(field);

/** The `not_found` failure of a field the model does not know, if it does not. */
export const unknownField = (core: ModelCore, field: string, path: string) =>
    knownField(core, field)
        ? undefined
        : fail("not_found", `no field "${field}"`, path);

/** A pair by axis with one axis' entry set: the same pair when it already holds it. */
export const withAxis = <V>(
    pair: { readonly rows: V; readonly cols: V },
    axis: "rows" | "cols",
    value: V,
): { readonly rows: V; readonly cols: V } =>
    pair[axis] === value ? pair : freeze({ ...pair, [axis]: value });
