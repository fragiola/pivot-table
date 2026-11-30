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
    computed,
    defineComponent,
    h,
    nextTick,
    onMounted,
    onScopeDispose,
    provide,
    type Slot,
    toRaw,
    watch,
} from "vue";
import {
    type PivotTableRef,
    setPivotTableRef,
} from "../composables/create-pivot-table-ref";
import { useView } from "../composables/internal";
import { type PivotTableContextValue, PivotTableKey } from "../context";
import { domProps, has } from "../utils/dom-props";
import {
    definePrimitive,
    type PivotTableComponent,
    type PrimitiveProps,
    type SlotFunction,
} from "../utils/primitive";
import {
    type AsProp,
    elementRef,
    onClient,
    type RenderSlot,
    renderElement,
} from "../utils/render";
import { createViewStore } from "../utils/view-store";

/** What the root shows. */
export interface RootState {
    /** a field is being dragged (with `dragAndDrop()`) */
    readonly dragging: boolean;
    readonly rowLayout: RowLayout;
}

/** The props of `PivotTable.Root`. */
export interface RootProps<
    T extends PivotTableTypes = DefaultTypes,
    F extends readonly AnyFeature[] = [],
> extends PrimitiveProps {
    /**
     * a model the app made (`createPivotTableModel`, in `setup`, never in a reactive object): a new
     * model identity is a new pivot table (every part mounts again). Without one the root makes and
     * keeps its own from `config` (or `default-config`), `records`, `fields`, `aggregators`,
     * `features` and `create-id`, read once, at mount
     */
    model?: PivotTableModel<T, F> | undefined;
    /** the document of the model the root makes (uncontrolled) */
    defaultConfig?:
        | PivotTableDocumentJson<T>
        | PivotTableDocument<T>
        | undefined;
    /**
     * the document, controlled (`v-model:config`): a new one is applied with `document.set` (its
     * unchanged parts keep their computation); `update:config` hears every other change of the
     * document, and a change the app does not take is put back after Vue's next flush
     */
    config?: PivotTableDocumentJson<T> | PivotTableDocument<T> | undefined;
    /** the records: a new array (by identity) is applied with `records.set` */
    records?: RecordsInput<T> | undefined;
    /** the fields of the model the root makes (read once, at mount) */
    fields?: readonly FieldConfig<T>[] | undefined;
    /** the aggregators of the model the root makes (read once, at mount; the built-ins by default) */
    aggregators?: readonly Aggregator[] | undefined;
    /** the features of the model the root makes (`[dragAndDrop()]`; read once, at mount) */
    features?: F | undefined;
    /** a new value's id, for the model the root makes (read once, at mount) */
    createId?: (() => string) | undefined;
    /** how many rows PageUp and PageDown move without a virtual window (default 10) */
    pageSize?: number | undefined;
    /** access to the model and the engine from outside the root (`usePivotTableRef`) */
    pivotTableRef?: PivotTableRef<T, F> | undefined;
}

/** The slots of `PivotTable.Root`. */
export interface RootSlots extends RenderSlot<RootState> {
    /** the pivot table: the app composes `PivotTable.Areas`, `PivotTable.Table` and the rest inside */
    default?: SlotFunction<RootState>;
}

/** The events of `PivotTable.Root`. */
export type RootEmits<T extends PivotTableTypes = DefaultTypes> = {
    /** the document after every command that changes it (not after `config`'s own): `v-model:config` */
    "update:config": (config: PivotTableDocument<T>) => true;
    /** what the engine announces (a command, a drag's step), for the app's live region */
    announce: (announcement: Announcement) => true;
};

/** The `meta` of the commands the root runs to apply its controlled props. */
const SYNC = Object.freeze({ source: "pivot-table-vue/controlled" });

/** The root's context and the key its element remounts on: one per model. */
interface Instance {
    readonly key: number;
    readonly context: PivotTableContextValue;
}

/**
 * The root's element: it gives the context, subscribes the store, attaches the engine, and reads
 * the root part's attributes (a drag's state).
 */
const RootElement = defineComponent(
    (props: {
        context: PivotTableContextValue;
        as: AsProp | undefined;
        attrs: Record<string, unknown>;
        slots: { default?: Slot | undefined; render?: Slot | undefined };
        heard: (event: "change" | "announce", value: unknown) => void;
    }) => {
        const { context } = props;
        const { model, engine, store } = context;
        provide(PivotTableKey, context);
        onClient(() => {
            const stops = [
                model.subscribe((event) => {
                    if (
                        event.meta !== SYNC &&
                        event.before.document !== event.after.document
                    ) {
                        props.heard("change", event.after.document);
                    }
                    store.emit();
                }),
                engine.adapter.subscribe(store.emit),
                engine.adapter.subscribe(store.preview.emit, "drag-preview"),
                engine.subscribe((announcement) =>
                    props.heard("announce", announcement),
                ),
            ];
            onScopeDispose(() => {
                for (const stop of stops) stop();
            });
        });
        // after each flush that follows a change, and once mounted (the parts rendered before the
        // engine was attached read again: a window's size), the engine focuses a stop waiting for
        // its element and its features measure
        watch(store.version, () => engine.adapter.flush(), { flush: "post" });
        onMounted(() => {
            store.emit();
            engine.adapter.flush();
        });
        // the app's `@keydown` listens after the engine's (attached here, after Vue patched the
        // element's listeners), so that it sees the keys the table took (`defaultPrevented`), as
        // React's delegated handler does
        const ref = elementRef((element) => {
            const detach = engine.adapter.attach(element);
            const onKeydown = (event: KeyboardEvent) => {
                const listener = props.attrs.onKeydown;
                for (const each of [listener].flat()) {
                    if (typeof each === "function") each(event);
                }
            };
            element.addEventListener("keydown", onKeydown);
            return () => {
                element.removeEventListener("keydown", onKeydown);
                detach();
            };
        });
        const attributes = useView(
            "PivotTable.Root",
            ({ engine }) => engine.get("root-attributes"),
            context,
        );
        return () => {
            const { onKeydown: _, ...attrs } = props.attrs;
            const state: RootState = {
                dragging: has(attributes.value, "dragging"),
                rowLayout: attributes.value["data-row-layout"] as RowLayout,
            };
            return renderElement({
                tag: "div",
                as: props.as,
                attrs,
                render: props.slots.render,
                state,
                ref,
                props: domProps(attributes.value),
                children: () => props.slots.default?.(state),
            });
        };
    },
    {
        name: "PivotTableRootElement",
        props: ["context", "as", "attrs", "slots", "heard"],
    },
);

/**
 * The pivot table: owns the engine of its model (the keyboard and the roving focus, the focus after
 * commits, the features), attaches it to its element, maps its controlled props onto commands and
 * gives its parts their subscriptions. It renders only its default slot: the app composes
 * `PivotTable.Areas`, `PivotTable.Table` and the rest inside. `v-model:config` follows the
 * document; `@announce` hears the engine's announcements.
 */
export const Root: PivotTableComponent<RootProps, RootSlots, RootEmits> =
    definePrimitive<RootProps, RootSlots, RootEmits>(
        "Root",
        [
            "model",
            "defaultConfig",
            "config",
            "records",
            "fields",
            "aggregators",
            "features",
            "createId",
            "pageSize",
            "pivotTableRef",
            "as",
        ],
        (props, { attrs, slots, emit }) => {
            const own = props.model
                ? null
                : (createPivotTableModel(
                      toRaw(
                          props.config ?? props.defaultConfig ?? { version: 1 },
                      ) as never,
                      {
                          records: toRaw(props.records ?? []) as never,
                          fields: toRaw(props.fields) as never,
                          aggregators: toRaw(props.aggregators),
                          features: toRaw(props.features) as never,
                          createId: props.createId,
                      },
                  ) as unknown as PivotTableModel);
            const modelOf = () =>
                (toRaw(props.model) ?? own) as unknown as PivotTableModel;
            let key = 0;
            const instance = computed((last?: Instance): Instance => {
                const model = modelOf();
                if (last?.context.model === model) return last;
                return {
                    key: ++key,
                    context: {
                        model,
                        engine: createPivotTableEngine(model, {
                            // read untracked: a new page size is no new engine
                            pageSize: toRaw(props).pageSize,
                        }) as unknown as PivotTableEngine,
                        store: createViewStore(),
                    },
                };
            });
            // a new page size is set on the same engine: nothing remounts or renders again
            watch(
                () => props.pageSize,
                (pageSize) =>
                    instance.value.context.engine.adapter.setOptions({
                        pageSize,
                    }),
            );

            // the controlled document: applied when the prop changes, or when the model's document
            // moved away from it (a change the app did not take)
            let synced: { config: unknown; document: unknown } | null = own
                ? {
                      config: toRaw(props.config),
                      document: own.get("pivot-table-json"),
                  }
                : null;
            const sync = () => {
                const config = toRaw(props.config);
                if (config === undefined) return;
                const model = modelOf();
                const current = model.get("pivot-table-json");
                if (
                    config !== current &&
                    !(synced?.config === config && synced.document === current)
                ) {
                    model.run(
                        "document.set",
                        { document: config as never },
                        { meta: SYNC },
                    );
                }
                synced = { config, document: model.get("pivot-table-json") };
            };
            watch(() => props.config, sync);
            // the records: applied when the prop is a new array
            let applied: unknown = own ? toRaw(props.records) : undefined;
            const syncRecords = () => {
                const records = toRaw(props.records);
                if (records === undefined || records === applied) return;
                applied = records;
                const model = modelOf();
                if (records !== model.get("records")) {
                    model.run(
                        "records.set",
                        { records: records as never },
                        { meta: SYNC },
                    );
                }
            };
            watch(() => props.records, syncRecords);
            // on the client only, as React's effects: a server render runs no command
            onClient(() => {
                sync();
                syncRecords();
            });

            const heard = (event: "change" | "announce", value: unknown) => {
                if (event === "announce") {
                    emit("announce", value);
                    return;
                }
                emit("update:config", value);
                // a parent that took it gave it back by then
                void nextTick().then(sync);
            };

            // the ref: attached while mounted, to the current model and engine
            let mounted = false;
            const attach = () => {
                const ref = props.pivotTableRef;
                if (!ref || !mounted) return;
                const { model, engine } = instance.value.context;
                setPivotTableRef(ref, { model, engine });
            };
            onMounted(() => {
                mounted = true;
                attach();
            });
            watch([() => props.pivotTableRef, instance], (_, [previous]) => {
                if (previous && previous !== props.pivotTableRef) {
                    setPivotTableRef(previous, null);
                }
                attach();
            });
            onScopeDispose(() => {
                mounted = false;
                if (props.pivotTableRef) {
                    setPivotTableRef(props.pivotTableRef, null);
                }
            });

            return () =>
                h(RootElement, {
                    key: instance.value.key,
                    context: instance.value.context,
                    as: props.as,
                    attrs,
                    // a new object each render: Root renders again for new attributes or a
                    // dynamic slot, and so must its element (Vue updates both in place)
                    slots: { default: slots.default, render: slots.render },
                    heard,
                });
        },
        ["update:config", "announce"],
    );
