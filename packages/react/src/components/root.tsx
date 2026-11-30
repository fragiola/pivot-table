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
import * as React from "react";
import {
    PivotTableContext,
    type PivotTableContextValue,
    usePivotTableContext,
} from "../context";
import {
    type PivotTableRef,
    setPivotTableRef,
} from "../hooks/create-pivot-table-ref";
import { useIsomorphicLayoutEffect, useView } from "../hooks/internal";
import { domProps, has } from "../utils/dom-props";
import { type DivPrimitiveProps, useRenderElement } from "../utils/use-render";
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
> extends DivPrimitiveProps<RootState> {
    /**
     * a model the app made (`createPivotTableModel`), kept by the app (`useState`): a new model
     * identity is a new pivot table. Without one the root makes and keeps its own from `config`
     * (or `defaultConfig`), `records`, `fields`, `aggregators`, `features` and `createId`, read
     * once, at mount
     */
    model?: PivotTableModel<T, F> | undefined;
    /** the document of the model the root makes (uncontrolled) */
    defaultConfig?:
        | PivotTableDocumentJson<T>
        | PivotTableDocument<T>
        | undefined;
    /**
     * the document, controlled: a new one is applied with `document.set` (its unchanged parts keep
     * their computation); with `onConfigChange`, which hears every change of the document
     */
    config?: PivotTableDocumentJson<T> | PivotTableDocument<T> | undefined;
    /** called with the document after every command that changes it (not after `config`'s own) */
    onConfigChange?: ((config: PivotTableDocument<T>) => void) | undefined;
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
    /** what the engine announces (a command, a drag's step), for the app's live region */
    onAnnounce?: ((announcement: Announcement) => void) | undefined;
    /** access to the model and the engine from outside the root (`usePivotTableRef`) */
    pivotTableRef?: PivotTableRef<T, F> | undefined;
    children?: React.ReactNode;
}

/** The `meta` of the commands the root runs to apply its controlled props. */
const SYNC = Object.freeze({ source: "pivot-table-react/controlled" });

/**
 * The pivot table: owns the engine of its model (the keyboard and the roving focus, the focus after
 * commits, the features), attaches it to its element, maps its controlled props onto commands and
 * gives its parts their subscriptions. It renders only its children: the app composes
 * `PivotTable.Areas`, `PivotTable.Table` and the rest inside.
 */
export function Root<
    T extends PivotTableTypes = DefaultTypes,
    const F extends readonly AnyFeature[] = [],
>(props: RootProps<T, F>) {
    const {
        model: modelProp,
        defaultConfig,
        config,
        onConfigChange,
        records,
        fields,
        aggregators,
        features,
        createId,
        pageSize,
        onAnnounce,
        pivotTableRef,
        children,
        ...rest
    } = props;
    const [own] = React.useState(() =>
        modelProp
            ? null
            : (createPivotTableModel(
                  (config ?? defaultConfig ?? { version: 1 }) as never,
                  {
                      records: (records ?? []) as never,
                      fields: fields as never,
                      aggregators,
                      features: features as never,
                      createId,
                  },
              ) as unknown as PivotTableModel),
    );
    const model = (modelProp ?? own) as unknown as PivotTableModel;
    // a new model is a new engine; a new `pageSize` is applied to the same one (below)
    const firstPageSize = React.useRef(pageSize);
    const context = React.useMemo<PivotTableContextValue>(
        () => ({
            model,
            engine: createPivotTableEngine(model, {
                pageSize: firstPageSize.current,
            }) as unknown as PivotTableEngine,
            store: createViewStore(),
        }),
        [model],
    );
    const { engine, store } = context;
    useIsomorphicLayoutEffect(() => {
        engine.adapter.setOptions({ pageSize });
    }, [engine, pageSize]);

    // the callbacks are read when called: a new function each render recreates nothing
    const latest = React.useRef({ onAnnounce, onConfigChange });
    latest.current = { onAnnounce, onConfigChange };
    useIsomorphicLayoutEffect(() => {
        const stops = [
            model.subscribe((event) => {
                if (
                    event.meta !== SYNC &&
                    event.before.document !== event.after.document
                ) {
                    latest.current.onConfigChange?.(
                        event.after.document as PivotTableDocument<T>,
                    );
                }
                store.emit();
            }),
            engine.adapter.subscribe(store.emit),
            engine.adapter.subscribe(store.preview.emit, "drag-preview"),
            engine.subscribe((announcement) =>
                latest.current.onAnnounce?.(announcement),
            ),
        ];
        // the parts rendered before the engine was attached read again (a window's size)
        store.emit();
        return () => {
            for (const stop of stops) stop();
        };
    }, [context]);

    // the controlled document: applied when the prop changes, or when the model's document moved
    // away from it (a change the app did not take)
    const synced = React.useRef<{ config: unknown; document: unknown }>(null);
    useIsomorphicLayoutEffect(() => {
        if (config === undefined) return;
        const current = model.get("pivot-table-json");
        const last = synced.current;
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
        synced.current = { config, document: model.get("pivot-table-json") };
    });
    // the records: applied when the prop is a new array
    const appliedRecords = React.useRef<unknown>(own ? records : undefined);
    useIsomorphicLayoutEffect(() => {
        if (records === undefined || records === appliedRecords.current) return;
        appliedRecords.current = records;
        if (records !== model.get("records")) {
            model.run(
                "records.set",
                { records: records as never },
                { meta: SYNC },
            );
        }
    });

    useIsomorphicLayoutEffect(() => {
        if (!pivotTableRef) return;
        setPivotTableRef(pivotTableRef, { model, engine });
        return () => setPivotTableRef(pivotTableRef, null);
    }, [pivotTableRef, model, engine]);

    const ref = React.useCallback(
        (element: HTMLElement | null) =>
            element ? engine.adapter.attach(element) : undefined,
        [engine],
    );
    return (
        <PivotTableContext.Provider value={context}>
            <RootElement rest={rest} rootRef={ref}>
                {children}
                <Flush />
            </RootElement>
        </PivotTableContext.Provider>
    );
}

/** The root's element: the root part's attributes (a drag's state) from the store. */
function RootElement(props: {
    rest: DivPrimitiveProps<RootState>;
    rootRef: React.RefCallback<HTMLElement>;
    children: React.ReactNode;
}) {
    const attributes = useView("PivotTable.Root", "root", ({ engine }) =>
        engine.get("root-attributes"),
    );
    const state: RootState = {
        dragging: has(attributes, "dragging"),
        rowLayout: attributes["data-row-layout"] as RowLayout,
    };
    return useRenderElement("div", props.rest, {
        state,
        ref: props.rootRef,
        props: { ...domProps(attributes), children: props.children },
    });
}

/**
 * Renders nothing: it renders with every change, after the parts it changed, and then lets the
 * engine focus a stop waiting for its element and its features measure (`engine.adapter.flush()`).
 */
function Flush() {
    const { engine } = usePivotTableContext("PivotTable.Root");
    useView("PivotTable.Root", "flush", ({ store }) => store.version());
    useIsomorphicLayoutEffect(() => {
        engine.adapter.flush();
    });
    return null;
}
