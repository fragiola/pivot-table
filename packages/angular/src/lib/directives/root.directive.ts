import {
    ApplicationRef,
    afterRenderEffect,
    computed,
    Directive,
    ErrorHandler,
    effect,
    inject,
    input,
    output,
    PLATFORM_ID,
    type Signal,
    untracked,
} from "@angular/core";
import {
    type Aggregator,
    type Announcement,
    type AnyFeature,
    createPivotTableEngine,
    createPivotTableModel,
    type DefaultTypes,
    type FieldConfig,
    type PivotTableDocument,
    type PivotTableDocumentJson,
    type PivotTableEngine,
    type PivotTableModel,
    type PivotTableTypes,
    type RecordsInput,
    type RowLayout,
} from "@fragiola/pivot-table";
import {
    bindAttributes,
    createViewStore,
    has,
    injectHost,
    PIVOT_TABLE_CONTEXT,
    type PivotTableContext,
    type PivotTableInstance,
    present,
    view,
} from "@fragiola/pivot-table-angular/internal";
import {
    type PivotTableRef,
    setPivotTableRef,
} from "../inject/create-pivot-table-ref";

/** What the root shows. */
export interface RootState {
    /** a field is being dragged (with `dragAndDrop()`) */
    readonly dragging: boolean;
    readonly rowLayout: RowLayout;
}

/** The `meta` of the commands the root runs to apply its controlled inputs. */
const SYNC = Object.freeze({ source: "pivot-table-angular/controlled" });

/**
 * The pivot table, on the element it renders in: `<div [pivotTableRoot]="model">`, or a bare
 * `pivotTableRoot` that makes and keeps its own model from `[config]` (or `[defaultConfig]`),
 * `[records]`, `[fields]`, `[aggregators]`, `[features]` and `[createId]`, read once. It owns the
 * engine of its model (the keyboard and the roving focus, the focus after commits, the features),
 * attaches it to its element, maps its controlled inputs onto commands and gives its parts their
 * subscriptions. `[(config)]` follows the document; `(announce)` hears the engine's announcements;
 * `#table="pivotTableRoot"` gives its `state()`. Zoneless: a change of the table renders before
 * the next task.
 */
@Directive({
    selector: "[pivotTableRoot]",
    exportAs: "pivotTableRoot",
    providers: [
        {
            provide: PIVOT_TABLE_CONTEXT,
            useFactory: (): PivotTableContext => inject(PivotTableRoot),
        },
    ],
})
export class PivotTableRoot<
    T extends PivotTableTypes = DefaultTypes,
    F extends readonly AnyFeature[] = [],
> implements PivotTableContext
{
    /**
     * a model the app made (`createPivotTableModel`), kept by the app: another model is another
     * pivot table, which every part reads again. Without one (a bare attribute) the root makes and
     * keeps its own from its other inputs, read once
     */
    readonly pivotTableRoot = input<PivotTableModel<T, F> | "" | undefined>(
        undefined,
    );
    /** the document of the model the root makes (uncontrolled) */
    readonly defaultConfig = input<
        PivotTableDocumentJson<T> | PivotTableDocument<T> | undefined
    >(undefined);
    /**
     * the document, controlled (`[(config)]`): a new one is applied with `document.set` (its
     * unchanged parts keep their computation); `(configChange)` hears every other change of the
     * document, and a change the app does not take (a one-way `[config]`) is put back after the
     * render that follows
     */
    readonly config = input<
        PivotTableDocumentJson<T> | PivotTableDocument<T> | undefined
    >(undefined);
    /** the document after every command that changes it (not after `config`'s own) */
    readonly configChange = output<PivotTableDocument<T>>();
    /** the records: a new array (by identity) is applied with `records.set` */
    readonly records = input<RecordsInput<T> | undefined>(undefined);
    /** the fields of the model the root makes (read once) */
    readonly fields = input<readonly FieldConfig<T>[] | undefined>(undefined);
    /** the aggregators of the model the root makes (read once; the built-ins by default) */
    readonly aggregators = input<readonly Aggregator[] | undefined>(undefined);
    /** the features of the model the root makes (`[dragAndDrop()]`; read once) */
    readonly features = input<F | undefined>(undefined);
    /** a new value's id, for the model the root makes (read once) */
    readonly createId = input<(() => string) | undefined>(undefined);
    /** how many rows PageUp and PageDown move without a virtual window (default 10) */
    readonly pageSize = input<number | undefined>(undefined);
    /** access to the model and the engine from outside the root (`injectPivotTableRef`) */
    readonly pivotTableRef = input<PivotTableRef<T, F> | undefined>(undefined);
    /** what the engine announces (a command, a drag's step), for the app's live region */
    readonly announce = output<Announcement>();

    private own: PivotTableModel | undefined;
    /** the controlled document last applied, and the model's document then */
    private synced: { config: unknown; document: unknown } | null = null;
    /** the records last applied (the ones the root's own model was made with) */
    private appliedRecords: unknown;
    private last: PivotTableInstance | undefined;
    private readonly application = inject(ApplicationRef);
    private readonly errorHandler = inject(ErrorHandler);
    private queued = false;

    /**
     * the model's engine and store, which the parts read: another one for another model (not an
     * app's API); a new page size is applied to the same engine (below)
     */
    readonly instance: Signal<PivotTableInstance> = computed(() => {
        const given = this.pivotTableRoot() || undefined;
        if (!given && !this.own) this.own = untracked(() => this.makeModel());
        const model = (given ?? this.own) as unknown as PivotTableModel;
        if (this.last?.model === model) return this.last;
        this.last = {
            model,
            engine: createPivotTableEngine(model, {
                pageSize: untracked(this.pageSize),
            }) as unknown as PivotTableEngine,
            store: createViewStore(),
        };
        return this.last;
    });

    private readonly attributes = view(this, ({ engine }) =>
        present(engine.get("root-attributes")),
    );

    /** what the root shows */
    readonly state: Signal<RootState> = computed(() => {
        const attributes = this.attributes();
        return {
            dragging: has(attributes, "dragging"),
            rowLayout: attributes["data-row-layout"] as RowLayout,
        };
    });

    constructor() {
        const host = injectHost();
        const browser = inject(PLATFORM_ID) === "browser";
        bindAttributes(host, this.attributes);
        effect((onCleanup) => {
            const { model, engine, store } = this.instance();
            untracked(() => {
                const stops = [
                    model.subscribe((event) => {
                        if (
                            event.meta !== SYNC &&
                            event.before.document !== event.after.document
                        ) {
                            this.configChange.emit(
                                event.after.document as PivotTableDocument<T>,
                            );
                        }
                        store.emit();
                        this.renderSoon();
                    }),
                    engine.adapter.subscribe(() => {
                        store.emit();
                        this.renderSoon();
                    }),
                    // the drag preview's point, once a frame: only the preview reads it
                    engine.adapter.subscribe(() => {
                        store.preview.emit();
                        this.renderSoon();
                    }, "drag-preview"),
                    engine.subscribe((announcement) =>
                        this.announce.emit(announcement),
                    ),
                ];
                if (browser) {
                    stops.push(engine.adapter.attach(host));
                    // the parts rendered before the engine was attached read again (a window's size)
                    store.emit();
                }
                onCleanup(() => {
                    for (const stop of stops) stop();
                });
            });
        });
        // the page size: set on the engine in place, nothing renders again
        effect(() => {
            const pageSize = this.pageSize();
            const { engine } = this.instance();
            untracked(() => engine.adapter.setOptions({ pageSize }));
        });
        // the controlled document: applied when the input changes (or the model does), on the
        // client only, as React's effects: a server render runs no command
        effect(() => {
            this.config();
            this.instance();
            if (browser) untracked(() => this.sync());
        });
        // the records: applied when the input is a new array
        effect(() => {
            const records = this.records();
            const { model } = this.instance();
            untracked(() => {
                if (
                    !browser ||
                    records === undefined ||
                    records === this.appliedRecords
                ) {
                    return;
                }
                this.appliedRecords = records;
                if (records !== model.get("records")) {
                    model.run(
                        "records.set",
                        { records: records as never },
                        { meta: SYNC },
                    );
                }
            });
        });
        // the ref: attached to the current model and engine while the root is rendered
        effect((onCleanup) => {
            const ref = this.pivotTableRef();
            const { model, engine } = this.instance();
            if (!ref) return;
            untracked(() => setPivotTableRef(ref, { model, engine }));
            onCleanup(() => setPivotTableRef(ref, null));
        });
        // after each render that follows a change: a document the app did not take is put back,
        // the engine focuses a stop waiting for its element and its features measure
        afterRenderEffect(() => {
            const { engine, store } = this.instance();
            store.version();
            untracked(() => {
                this.sync();
                engine.adapter.flush();
            });
        });
    }

    /** The model a bare root makes, from its inputs as they are now. */
    private makeModel(): PivotTableModel {
        const records = this.records();
        const config = this.config();
        const model = createPivotTableModel(
            (config ?? this.defaultConfig() ?? { version: 1 }) as never,
            {
                records: (records ?? []) as never,
                fields: this.fields() as never,
                aggregators: this.aggregators(),
                features: this.features() as never,
                createId: this.createId(),
            },
        ) as unknown as PivotTableModel;
        this.synced = { config, document: model.get("pivot-table-json") };
        this.appliedRecords = records;
        return model;
    }

    /**
     * Applies the controlled document when the input moved, or when the model's document moved
     * away from it (a change the app did not take), as React does at its next render.
     */
    private sync(): void {
        const config = this.config();
        if (config === undefined) return;
        const { model } = this.instance();
        const current = model.get("pivot-table-json");
        const last = this.synced;
        if (
            config !== current &&
            !(last?.config === config && last.document === current)
        ) {
            model.run(
                "document.set",
                { document: config as never },
                { meta: SYNC },
            );
        }
        this.synced = { config, document: model.get("pivot-table-json") };
    }

    /**
     * Renders a change of the table before the next task (a microtask), as Vue flushes its own
     * (`../guidelines/architecture/core-and-adapters.md#an-angular-adapter-without-zonejs`):
     * zoneless Angular would render it in a later task, so a key press that moved the focus would
     * still show the old view to whatever reads the page right after it. One render per root and
     * task, none once the application is destroyed; an error of that render goes to the app's
     * `ErrorHandler`, as one of Angular's own scheduled renders does.
     */
    private renderSoon(): void {
        if (this.queued) return;
        this.queued = true;
        queueMicrotask(() => {
            this.queued = false;
            if (this.application.destroyed) return;
            try {
                this.application.tick();
            } catch (error) {
                this.errorHandler.handleError(error);
            }
        });
    }
}
