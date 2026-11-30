// The model (`../guidelines/architecture/model-api.md`): the pivot configuration and its records
// behind the five verbs, a command bus with middleware and events. Only `run` changes the state; a
// command never throws on bad input, and a failed one (a batch's later command, a dry run) leaves
// nothing behind. Shaped like Query Builder's (fragiola/query-builder,
// packages/core/src/model/query-builder-model.ts), same author and licence.
import type { Aggregator } from "../aggregators/define-aggregator";
import { envelopeSchema } from "../commands/batch";
import { CATALOGUE } from "../commands/catalogue";
import type {
    CommandEnvelope,
    CommandMap,
    CommandName,
    CommandResult,
    PayloadOf,
} from "../commands/command-types";
import { fail, type ModelCore } from "../commands/define";
import { createComputation } from "../compute/computation";
import { loadPivotTable } from "../document/load-pivot-table";
import type {
    DefaultTypes,
    PivotTableDocumentJson,
    PivotTableTypes,
} from "../document/pivot-table-types";
import { PivotTableValidationError } from "../document/pivot-table-validation-error";
import { rulesOf } from "../document/validate-pivot-table";
import type {
    AnyFeature,
    FeatureCommandsOf,
    FeatureGetOf,
    FeatureIsOf,
} from "../features/feature-types";
import { featureOf } from "../features/keys";
import { checkFeatures, setFeatures } from "../features/registry";
import type { FieldConfig, RecordsInput } from "../fields/field-types";
import { normalizeRecords } from "../fields/normalize-records";
import type { JsonSchema } from "../schema/json-schema";
import { validateSchema } from "../schema/validate-schema";
import { type GetMap, getters, type IsMap, questions } from "../state/queries";
import { freeze, type PivotTableState, type Store } from "../state/store";

/** What `createPivotTableModel` reads beside the document (D2): the source and the app's say. */
export interface PivotTableOptions<
    T extends PivotTableTypes = DefaultTypes,
    F extends readonly AnyFeature[] = readonly AnyFeature[],
> {
    /** objects, or arrays whose first row is the header */
    readonly records: RecordsInput<T>;
    readonly fields?: readonly FieldConfig<T>[];
    /** the aggregators a value may name: the root's built-ins when omitted */
    readonly aggregators?: readonly Aggregator[];
    /** the opt-in features (`dragAndDrop()`, `virtualization()`), fixed at creation */
    readonly features?: F;
    /** a new value's id; a counter (`v1`, `v2`, ...) skipping the document's by default */
    readonly createId?: () => string;
}

/** The options of `run`: a step of a continuous gesture, free data for middleware and listeners. */
export interface RunOptions {
    readonly transient?: boolean;
    readonly meta?: unknown;
}

/** What a middleware sees: the command (narrowing its payload, which it may rewrite) and more. */
export type MiddlewareContext<T extends PivotTableTypes = DefaultTypes> = {
    [C in CommandName]: {
        readonly command: C;
        /** rewritable: the rewritten payload is validated again */
        payload: PayloadOf<C, T>;
    };
}[CommandName] & {
    /** the committed state, before this command */
    readonly state: PivotTableState<T>;
    /** reads as the command sees it (inside a batch, after its previous commands) */
    readonly get: PivotTableModel<T>["get"];
    readonly meta: unknown;
    readonly transient: boolean;
    /** `can`, `check` or a drag's hover: no side effects */
    readonly dryRun: boolean;
};

/** A middleware: runs outermost first; `next()` runs the rest and returns the result. */
export type Middleware<T extends PivotTableTypes = DefaultTypes> = {
    m(context: MiddlewareContext<T>, next: () => CommandResult): CommandResult;
}["m"];

/** What a listener hears, once per commit. */
export interface CommandEvent<T extends PivotTableTypes = DefaultTypes> {
    readonly command: string;
    readonly payload: unknown;
    readonly result: unknown;
    readonly before: PivotTableState<T>;
    readonly after: PivotTableState<T>;
    readonly transient: boolean;
    readonly meta: unknown;
    /** a batch's commands */
    readonly commands?: readonly CommandEnvelope[];
}

/** The commands of a model: the core's and its features'. */
type Commands<
    T extends PivotTableTypes,
    F extends readonly AnyFeature[],
> = CommandMap<T> & FeatureCommandsOf<F>;

/** The `get` keys of a model: the core's and its features'. */
type Gets<
    T extends PivotTableTypes,
    F extends readonly AnyFeature[],
> = GetMap<T> & FeatureGetOf<F>;

/** The `is` keys of a model: the core's and its features'. */
type Questions<F extends readonly AnyFeature[]> = IsMap & FeatureIsOf<F>;

type PayloadIn<M, K extends keyof M> = M[K] extends { payload: infer P }
    ? P
    : never;
type ResultIn<M, K extends keyof M> = M[K] extends { result: infer R }
    ? R
    : never;

/** The payload argument of a read: none for a key that takes none. */
type PayloadArg<P> = P extends undefined ? [] : [P];

/** The pivot table's model: the five verbs, middleware, events and untrusted JSON. */
export interface PivotTableModel<
    T extends PivotTableTypes = DefaultTypes,
    F extends readonly AnyFeature[] = readonly AnyFeature[],
> {
    run<C extends keyof Commands<T, F>>(
        command: C,
        payload: PayloadIn<Commands<T, F>, C>,
        options?: RunOptions,
    ): CommandResult<ResultIn<Commands<T, F>, C>>;
    can<C extends keyof Commands<T, F>>(
        command: C,
        payload: PayloadIn<Commands<T, F>, C>,
    ): boolean;
    check<C extends keyof Commands<T, F>>(
        command: C,
        payload: PayloadIn<Commands<T, F>, C>,
    ): CommandResult<ResultIn<Commands<T, F>, C>>;
    get<K extends keyof Gets<T, F>>(
        key: K,
        ...payload: PayloadArg<PayloadIn<Gets<T, F>, K>>
    ): ResultIn<Gets<T, F>, K>;
    is<K extends keyof Questions<F>>(
        key: K,
        ...payload: PayloadArg<Questions<F>[K]>
    ): boolean;
    /** adds a middleware; returns its removal */
    use(middleware: Middleware<T>): () => void;
    /** listens to every commit; returns the unsubscription */
    subscribe(listener: (event: CommandEvent<T>) => void): () => void;
    /** runs a command given as untrusted JSON (`{ command, payload }`), validated first */
    dispatch(envelope: unknown, options?: RunOptions): CommandResult;
}

/** A middleware's refusal. */
export const veto = (message: string) => fail("vetoed", message);

/** The `invalid_payload` failure of a value against its schema, if it does not fit. */
function invalid(value: unknown, schema: JsonSchema, path = "") {
    const issues = validateSchema(value, schema, path);
    const [first] = issues;
    return (
        first &&
        fail(
            "invalid_payload",
            `${first.path || "the payload"} ${first.message}`,
            first.path,
            issues,
        )
    );
}

/** A reducer's failure placed under an inner command's path (`/commands/<i>` in a batch). */
function under(path: string, result: CommandResult): CommandResult {
    if (result.ok || !path) return result;
    const { error } = result;
    return fail(
        error.code,
        error.message,
        path + (error.path ?? ""),
        error.issues?.map((issue) => ({ ...issue, path: path + issue.path })),
    );
}

/** Adds to a set, returning the removal (`use`, `subscribe`). */
const adder =
    <V>(set: Set<V>) =>
    (value: V) => {
        set.add(value);
        return () => {
            set.delete(value);
        };
    };

/**
 * Loads a document (D1) over records (D2): throws a `PivotTableValidationError` with every issue
 * when the document or the records are invalid, and an `Error` naming the feature when a feature's
 * requirement is not installed.
 */
export function createPivotTableModel<
    T extends PivotTableTypes = DefaultTypes,
    const F extends readonly AnyFeature[] = [],
>(
    json: PivotTableDocumentJson<T>,
    options: PivotTableOptions<T, F>,
): PivotTableModel<T, F> {
    const opts = options as unknown as PivotTableOptions;
    const features = opts.features ?? [];
    checkFeatures(features);
    const configs = opts.fields ?? [];
    const rules = rulesOf({ fields: configs, aggregators: opts.aggregators });
    let count = 0;
    const counter = (taken: ReadonlySet<string>) => {
        let next: string;
        do next = `v${++count}`;
        while (taken.has(next));
        return next;
    };
    const loaded = loadPivotTable(json, rules, (taken) =>
        opts.createId ? opts.createId() : counter(taken),
    );
    const records = normalizeRecords(opts.records, "/records");
    if (records.issue) {
        throw new PivotTableValidationError([...loaded.issues, records.issue]);
    }
    if (loaded.issues.length > 0) {
        throw new PivotTableValidationError(loaded.issues);
    }
    const store: Store = {
        state: freeze({ document: loaded.document, records: records.records }),
    };
    const middleware = new Set<Middleware>();
    const listeners = new Set<(event: CommandEvent) => void>();
    let flags = { meta: undefined as unknown, transient: false, dryRun: false };
    let running = false;
    let dry = 0;
    const computation = createComputation(() => store.state, rules, configs);
    const core: ModelCore = {
        store,
        rules,
        computation,
        // a dry run (`can`, `check`, a drag's hover) never asks the app for an id
        createId: () => {
            if (flags.dryRun) return `\u0000${++dry}`;
            const taken = new Set(
                store.state.document.values.map((value) => value.id),
            );
            let id: string;
            do id = opts.createId ? opts.createId() : counter(taken);
            while (taken.has(id));
            return id;
        },
        runInner: (command, payload, path) => execute(command, payload, path),
    };
    const context = {
        state: () => store.state,
        rules,
        computation,
        catalogue: CATALOGUE,
    };
    const read = getters(context);
    const ask = questions(context);
    let committed = store.state;

    function execute(
        command: string,
        payload: unknown,
        path: string,
    ): CommandResult {
        const definition = CATALOGUE.find((each) => each.name === command);
        if (!definition) {
            const feature = featureOf("commands", command);
            return fail(
                "not_found",
                feature
                    ? `command "${command}" needs the ${feature} feature`
                    : `no command "${command}"`,
                path || undefined,
            );
        }
        const chain = [...middleware];
        const context = {
            command,
            payload,
            state: committed,
            get: model.get,
            ...flags,
        } as MiddlewareContext;
        const step = (i: number): CommandResult => {
            const each = chain[i];
            if (each) {
                try {
                    return each(context, () => step(i + 1));
                } catch (error) {
                    return fail(
                        "middleware_error",
                        String(error),
                        path || undefined,
                    );
                }
            }
            return (
                (context.payload !== payload &&
                    invalid(context.payload, definition.payloadSchema, path)) ||
                under(path, definition.reduce(context.payload as never, core))
            );
        };
        return invalid(payload, definition.payloadSchema, path) || step(0);
    }

    function runCommand(
        command: string,
        payload: unknown,
        options: RunOptions | undefined,
        dryRun: boolean,
    ): CommandResult {
        if (running) return fail("refused", "a command is running");
        running = true;
        const before = store.state;
        flags = {
            meta: options?.meta,
            transient: options?.transient ?? false,
            dryRun,
        };
        let result: CommandResult | undefined;
        try {
            result = execute(command, payload, "");
        } catch (error) {
            // a reducer's bug or an app's callback (a comparator, a derivation) that threw
            result = fail("refused", String(error));
        } finally {
            if (!result?.ok || dryRun) store.state = before;
            running = false;
        }
        if (result.ok && store.state !== before) {
            committed = store.state;
            const event: CommandEvent = {
                command,
                payload,
                result: result.value,
                before,
                after: committed,
                transient: flags.transient,
                meta: flags.meta,
                ...(command === "batch" && {
                    commands: (payload as CommandMap["batch"]["payload"])
                        .commands,
                }),
            };
            for (const listener of [...listeners]) listener(event);
        }
        return result;
    }

    const check = (command: string, payload: unknown) =>
        runCommand(command, payload, undefined, true);
    const model = freeze({
        run: (command: string, payload: unknown, options?: RunOptions) =>
            runCommand(command, payload, options, false),
        can: (command: string, payload: unknown) => check(command, payload).ok,
        check,
        get: (key: keyof GetMap, payload?: unknown) =>
            Object.hasOwn(read, key)
                ? (read[key] as (payload: unknown) => unknown)(payload)
                : undefined,
        is: (key: keyof IsMap, payload?: unknown) =>
            Object.hasOwn(ask, key) &&
            (ask[key] as (payload: unknown) => boolean)(payload),
        use: adder(middleware),
        subscribe: adder(listeners),
        dispatch(envelope: unknown, options?: RunOptions) {
            return (
                invalid(envelope, envelopeSchema) ||
                runCommand(
                    (envelope as CommandEnvelope).command,
                    (envelope as CommandEnvelope).payload,
                    options,
                    false,
                )
            );
        },
    });
    setFeatures(model, features);
    return model as unknown as PivotTableModel<T, F>;
}
