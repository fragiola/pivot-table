// The engine (D6, D7, D10): one pivot table on screen. It holds what depends on the screen (the
// table's tab stop and the roving focus over its headers and cells, focus kept across commits),
// runs the keyboard of D6 for both row layouts, turns the model's commits into announcements as
// data, adds the view's state to the part attributes, and runs the model's features at their hook
// points. It reaches the DOM only through the attached root element (its `ownerDocument` and
// `defaultView`); it changes the model only by running commands. Shaped like Query Builder's
// (fragiola/query-builder, packages/core/src/engine/query-builder-engine.ts), same author and
// licence.
import type {
    AttributesGetMap,
    MutableAttributes,
    PartAttributes,
    PartName,
} from "../attributes/part-attributes";
import { stopAt, type TableGrid } from "../attributes/table-grid";
import type { CommandResult } from "../commands/command-types";
import { fail, ok } from "../commands/define";
import type { Axis, KeyPath } from "../document/pivot-table-types";
import type {
    AnyFeature,
    EngineKit,
    FeatureEngine,
    FeatureEngineGetOf,
    FeatureRunOf,
    KeyTarget,
} from "../features/feature-types";
import { featureOf } from "../features/keys";
import { featuresOf } from "../features/registry";
import type {
    CommandEvent,
    Middleware,
    PivotTableModel,
} from "../model/pivot-table-model";
import { directionOf } from "./direction";
import type {
    Announcement,
    EngineGetMap,
    EngineIsMap,
    EngineRunMap,
    GridPosition,
    StyleRequest,
    ViewKey,
} from "./engine-types";
import {
    type Anchor,
    anchorOf,
    firstStop,
    type Move,
    moveFrom,
    onStop,
    resolveAnchor,
} from "./focus";

type PayloadArg<P> = P extends undefined ? [] : [P];

/** The engine's actions, its own and its model's features'. */
type Runs<F extends readonly AnyFeature[]> = EngineRunMap & FeatureRunOf<F>;
/** The engine's reads, its own and its model's features'. */
type Gets<F extends readonly AnyFeature[]> = EngineGetMap &
    FeatureEngineGetOf<F>;

/** A pivot table on screen: the five verbs, typed with its model's features' keys. */
export interface PivotTableEngine<
    F extends readonly AnyFeature[] = readonly AnyFeature[],
> {
    run<K extends keyof Runs<F>>(
        key: K,
        ...payload: PayloadArg<Runs<F>[K]>
    ): CommandResult;
    can<K extends keyof Runs<F>>(
        key: K,
        ...payload: PayloadArg<Runs<F>[K]>
    ): boolean;
    check<K extends keyof Runs<F>>(
        key: K,
        ...payload: PayloadArg<Runs<F>[K]>
    ): CommandResult;
    get<K extends keyof Gets<F>>(
        key: K,
        ...payload: PayloadArg<
            Gets<F>[K] extends { payload: infer P } ? P : never
        >
    ): Gets<F>[K] extends { result: infer R } ? R : never;
    is<K extends keyof EngineIsMap>(
        key: K,
        ...payload: PayloadArg<EngineIsMap[K]>
    ): boolean;
    /** the announcements, for the app's live region; returns the unsubscription */
    subscribe(listener: (announcement: Announcement) => void): () => void;
    /** what only an adapter calls */
    readonly adapter: {
        /** binds the root element (`ownerDocument`/`defaultView` are its); returns the detach */
        attach(root: HTMLElement): () => void;
        /** after a render: focuses a stop or a field waiting for its element, lets features measure */
        flush(): void;
        /**
         * listens to view changes (the tab stop, a drag, a window): the parts read again; with a
         * key, to its changes alone (`"drag-preview"`: the pointer of a pointer drag, each frame)
         */
        subscribe(listener: () => void, key?: ViewKey): () => void;
        /** replaces the options in place (a new `pageSize` prop): nothing renders again */
        setOptions(options: PivotTableEngineOptions): void;
        readonly model: PivotTableModel;
    };
}

/** The features a model type was created with. */
export type FeaturesOf<M> =
    M extends PivotTableModel<infer _T, infer F> ? F : [];

/** The options of `createPivotTableEngine`. */
export interface PivotTableEngineOptions {
    /** how many rows PageUp and PageDown move without a window that says (default 10) */
    readonly pageSize?: number;
}

const STOP =
    '[data-pivot-table-part="cell"],[data-pivot-table-part="header-cell"]';
const FIELD = '[data-pivot-table-part="field"]';
const VALUE = '[data-pivot-table-part="value"]';

/** The keys of the grid (D6): a move, by key and Ctrl. */
const MOVES: Readonly<Record<string, Move>> = {
    ArrowLeft: "left",
    ArrowRight: "right",
    ArrowUp: "up",
    ArrowDown: "down",
    Home: "row-start",
    End: "row-end",
    "ctrl+Home": "first",
    "ctrl+End": "last",
    PageUp: "page-up",
    PageDown: "page-down",
};

/** Left for Right and Right for Left; any other key as it is. */
const flipped = (key: string): string =>
    key === "ArrowLeft"
        ? "ArrowRight"
        : key === "ArrowRight"
          ? "ArrowLeft"
          : key;

/** A set of listeners: `add` returns the removal, `emit` calls each. */
function listenersOf<A extends unknown[]>() {
    const set = new Set<(...args: A) => void>();
    return {
        add(listener: (...args: A) => void) {
            set.add(listener);
            return () => {
                set.delete(listener);
            };
        },
        emit(...args: A) {
            for (const listener of [...set]) listener(...args);
        },
    };
}

/** A grid position from an element's `data-row-index` and `data-col-index`. */
function positionOf(element: Element): GridPosition | null {
    const row = element.getAttribute("data-row-index");
    const col = element.getAttribute("data-col-index");
    return row === null || col === null
        ? null
        : { rowIndex: Number(row), colIndex: Number(col) };
}

/** The payload fields an announcement repeats. */
const ANNOUNCED = ["field", "axis", "key", "valueId"] as const;

/**
 * Makes the engine of a model: the model's features (`createPivotTableModel(..., { features })`)
 * are set up for it.
 */
export function createPivotTableEngine<
    // any model, whatever its registry: its features type the engine
    M extends Pick<PivotTableModel, "dispatch">,
>(
    model: M,
    initialOptions: PivotTableEngineOptions = {},
): PivotTableEngine<FeaturesOf<M>> {
    const base = model as unknown as PivotTableModel;
    // read at each key, so a new one applies with no new engine
    let options = initialOptions;
    let root: HTMLElement | undefined;
    let anchor: Anchor | undefined;
    let pending: { field: string } | "stop" | undefined;
    let focusWasOnStop = false;
    let hasFocus = false;
    const views = listenersOf<[]>();
    /** the view keys' own listeners, made when first subscribed to */
    const keyed = new Map<ViewKey, ReturnType<typeof listenersOf<[]>>>();
    const channel = (key: ViewKey | undefined) => {
        if (!key) return views;
        let listeners = keyed.get(key);
        if (!listeners) {
            listeners = listenersOf<[]>();
            keyed.set(key, listeners);
        }
        return listeners;
    };
    const announcements = listenersOf<[Announcement]>();
    const grid = (): TableGrid => base.get("grid");

    /** The anchor's position now, on a stop (none in a grid with no stop). */
    const anchorAt = (): GridPosition | null => {
        const g = grid();
        if (!anchor) return firstStop(g);
        return onStop(g, resolveAnchor(g, anchor));
    };
    /** The stop the anchor is in: its first row and column. */
    const active = (): GridPosition | null => {
        const at = anchorAt();
        const stop = at && stopAt(grid(), at.rowIndex, at.colIndex);
        return stop && { rowIndex: stop.rowIndex, colIndex: stop.colIndex };
    };

    const flush = () => {
        if (!root) return;
        if (pending === "stop") {
            const at = active();
            const element = at && findStop(root, at);
            if (element) {
                pending = undefined;
                element.focus();
            }
        } else if (pending) {
            const field = pending.field;
            const element = [...root.querySelectorAll<HTMLElement>(FIELD)].find(
                (each) => each.getAttribute("data-field") === field,
            );
            if (element) {
                pending = undefined;
                element.focus();
            }
        }
    };
    /** The element of a stop: at its first row and column, or cut by a window (a header). */
    const findStop = (element: HTMLElement, at: GridPosition) => {
        const exact = element.querySelector<HTMLElement>(
            `[data-row-index="${at.rowIndex}"][data-col-index="${at.colIndex}"]`,
        );
        if (exact) return exact;
        const stop = stopAt(grid(), at.rowIndex, at.colIndex);
        if (stop?.part !== "header-cell") return null;
        return (
            [...element.querySelectorAll<HTMLElement>(STOP)].find((each) => {
                const p = positionOf(each);
                return (
                    p &&
                    p.rowIndex >= stop.rowIndex &&
                    p.rowIndex < stop.rowIndex + stop.rowSpan &&
                    p.colIndex >= stop.colIndex &&
                    p.colIndex < stop.colIndex + stop.colSpan
                );
            }) ?? null
        );
    };

    const kit: EngineKit = {
        model: base,
        root: () => root,
        grid,
        focus: (at) => focusAt(at),
        focusField(field) {
            pending = { field };
            flush();
        },
        changed: (key) => (key ? keyed.get(key)?.emit() : views.emit()),
        announce: (announcement) => announcements.emit(announcement),
    };
    const parts: FeatureEngine[] = featuresOf(base).flatMap((feature) =>
        feature.engine ? [feature.engine(kit)] : [],
    );
    const featureRun = Object.assign({}, ...parts.map((part) => part.run));
    const featureGet = Object.assign({}, ...parts.map((part) => part.get));
    const featureIs = Object.assign({}, ...parts.map((part) => part.is));

    /** Moves the focus to a position (the stop covering it), revealing it first. */
    function focusAt(at: GridPosition) {
        const g = grid();
        if (!stopAt(g, at.rowIndex, at.colIndex)) return;
        anchor = anchorOf(g, at);
        // waiting before a reveal renders: a focus the render moves is not the user's
        pending = "stop";
        for (const part of parts) part.reveal?.(at);
        flush();
        views.emit();
    }

    /** The tab stop: the active stop, or where a feature puts it while that one is not rendered. */
    const tabStop = (): GridPosition | null => {
        let at = active();
        if (!at) return null;
        for (const part of parts) at = part.tabStop?.(at) ?? at;
        return at;
    };

    const runCommand = (command: string, payload: object): CommandResult =>
        base.run(command as "group.toggle", payload as never);

    /** The table's own keys on a stop (D6): true when one was taken. */
    const tableKey = (event: KeyboardEvent, at: GridPosition): boolean => {
        const g = grid();
        const stop = stopAt(g, at.rowIndex, at.colIndex);
        if (!stop) return false;
        // the anchor stays where it was inside the stop (the row or column the focus came from)
        const current = anchorAt();
        const from =
            current &&
            current.rowIndex >= stop.rowIndex &&
            current.rowIndex < stop.rowIndex + stop.rowSpan &&
            current.colIndex >= stop.colIndex &&
            current.colIndex < stop.colIndex + stop.colSpan
                ? current
                : at;
        const header = stop.part === "header-cell" ? stop : undefined;
        const group = header?.header.kind === "group";
        // in a right-to-left table the columns run from the right: Left and Right swap, so each
        // moves the way it points (and the tree column expands and collapses the way it reads)
        const pressed =
            root && directionOf(root) === "rtl"
                ? flipped(event.key)
                : event.key;
        if ((pressed === "Enter" || pressed === " ") && header) {
            if (!group) return false;
            runCommand("group.toggle", {
                axis: header.axis,
                key: header.header.key,
            });
            return true;
        }
        // the compact rows' tree column (a treegrid): Right expands or goes in, Left collapses or out
        const tree =
            header?.axis === "rows" &&
            g.rowLayout === "compact" &&
            header.header.level === 0 &&
            header.header.kind !== "value";
        if (tree && (pressed === "ArrowRight" || pressed === "ArrowLeft")) {
            const { key, collapsed } = header.header;
            const toggle = (to: boolean) =>
                runCommand("group.set-collapsed", {
                    axis: "rows",
                    key,
                    collapsed: to,
                });
            if (pressed === "ArrowRight" && group) {
                if (collapsed) toggle(false);
                else
                    focusAt({
                        rowIndex: stop.rowIndex + stop.rowSpan,
                        colIndex: from.colIndex,
                    });
                return true;
            }
            if (pressed === "ArrowLeft") {
                if (group && !collapsed) {
                    toggle(true);
                    return true;
                }
                if (key.length > 1) {
                    const parent = g.rowHeaders.find(
                        (each) =>
                            each.level === 0 &&
                            each.kind === "group" &&
                            each.key.length === key.length - 1 &&
                            each.key.every((part, i) => part === key[i]),
                    );
                    if (parent) {
                        focusAt({
                            rowIndex: g.headRowCount + parent.start,
                            colIndex: from.colIndex,
                        });
                    }
                    return true;
                }
            }
        }
        const move =
            MOVES[event.ctrlKey || event.metaKey ? `ctrl+${pressed}` : pressed];
        if (!move) return false;
        const page =
            parts.reduce<number | undefined>(
                (size, part) => size ?? part.pageSize?.(),
                undefined,
            ) ??
            options.pageSize ??
            10;
        const to = moveFrom(g, from, stop, move, Math.max(1, page));
        if (to) focusAt(to);
        return true;
    };

    /** Notes whether the focus is on a stop when a command starts, to keep it there after. */
    const noteFocus: Middleware = (context, next) => {
        if (!context.dryRun) {
            const focused = root?.ownerDocument.activeElement;
            focusWasOnStop =
                !!focused && !!root?.contains(focused) && focused.matches(STOP);
        }
        return next();
    };

    /** A commit, while attached: its announcement, and the focus kept on its stop. */
    const onCommit = ({ command, payload }: CommandEvent) => {
        const announcement: Record<string, unknown> = { kind: command };
        for (const name of ANNOUNCED) {
            const value = (payload as Record<string, unknown> | undefined)?.[
                name
            ];
            if (value !== undefined) announcement[name] = value;
        }
        if (command.startsWith("group.")) {
            announcement.collapsed = base.is("group-collapsed", {
                axis: announcement.axis as Axis,
                key: announcement.key as KeyPath,
            });
        }
        announcements.emit(announcement as unknown as Announcement);
        if (focusWasOnStop) {
            focusWasOnStop = false;
            const at = active();
            if (at) {
                for (const part of parts) part.reveal?.(at);
                // focused once the adapter rendered the commit (`adapter.flush()`)
                pending = "stop";
            }
        }
        views.emit();
    };

    /** Runs (or, dry, checks) an engine action. */
    const act = (
        key: string,
        payload: unknown,
        dry: boolean,
    ): CommandResult => {
        const action = featureRun[key] as
            | ((payload: unknown, dry: boolean) => CommandResult)
            | undefined;
        if (action) return action(payload, dry);
        if (key !== "focus") {
            const owner = featureOf("engineRun", key);
            return fail(
                "not_found",
                owner
                    ? `"${key}" requires the ${owner}() feature`
                    : `no action "${key}"`,
            );
        }
        const at = payload as GridPosition;
        if (!stopAt(grid(), at.rowIndex, at.colIndex)) {
            return fail("not_found", "no stop at that position");
        }
        if (!dry) focusAt(at);
        return ok(at);
    };

    /** A part's attributes: the model's, with the tab stop and the features' state. */
    const attributes = (key: keyof AttributesGetMap, payload: unknown) => {
        const record = (base.get as (key: string, payload: unknown) => unknown)(
            key,
            payload,
        ) as PartAttributes | undefined;
        if (!record) return record;
        const part = record["data-pivot-table-part"] as PartName;
        const out: MutableAttributes = { ...record };
        if (part === "cell" || part === "header-cell") {
            const at = tabStop();
            const here = stopAt(
                grid(),
                Number(record["data-row-index"]),
                Number(record["data-col-index"]),
            );
            const isStop =
                !!at &&
                !!here &&
                at.rowIndex >= here.rowIndex &&
                at.rowIndex < here.rowIndex + here.rowSpan &&
                at.colIndex >= here.colIndex &&
                at.colIndex < here.colIndex + here.colSpan;
            out.tabindex = isStop ? 0 : -1;
            if (isStop && hasFocus) out["data-focused"] = "";
        }
        for (const each of parts) each.attributes?.(part, payload, out, record);
        return out;
    };

    const style = (request: StyleRequest) => {
        for (const part of parts) {
            const found = part.styleOf?.(request);
            if (found) return found;
        }
        return undefined;
    };

    /** What a key was pressed on, if it is a part of the table or the field list. */
    const targetOf = (event: Event): KeyTarget | null => {
        const target = event.target as Element | null;
        if (!target?.matches || !root?.contains(target)) return null;
        if (target.matches(STOP)) {
            const at = positionOf(target);
            return (
                at && {
                    part: target.getAttribute(
                        "data-pivot-table-part",
                    ) as "cell",
                    ...at,
                }
            );
        }
        if (target.matches(FIELD)) {
            const field = target.getAttribute("data-field");
            return field === null ? null : { part: "field", field };
        }
        if (target.matches(VALUE)) {
            const valueId = target.getAttribute("data-value-id");
            return valueId === null ? null : { part: "value", valueId };
        }
        return { part: "root" };
    };

    const engine = {
        run: (key: string, payload?: unknown) => act(key, payload, false),
        can: (key: string, payload?: unknown) => act(key, payload, true).ok,
        check: (key: string, payload?: unknown) => act(key, payload, true),
        get(key: string, payload?: unknown) {
            if (key === "active") return active();
            if (key === "style-by") return style(payload as StyleRequest);
            if (/attributes/.test(key)) {
                return attributes(key as keyof AttributesGetMap, payload);
            }
            const read = featureGet[key] as
                | ((payload: unknown) => unknown)
                | undefined;
            return read?.(payload);
        },
        is(key: string, payload?: unknown) {
            const ask = featureIs[key] as
                | ((payload: unknown) => boolean)
                | undefined;
            return !!ask?.(payload);
        },
        subscribe: announcements.add,
        adapter: Object.freeze({
            model: base,
            setOptions(next: PivotTableEngineOptions) {
                options = next;
            },
            flush() {
                for (const part of parts) part.rendered?.();
                flush();
            },
            subscribe: (listener: () => void, key?: ViewKey) =>
                channel(key).add(listener),
            attach(element: HTMLElement) {
                root = element;
                const onKey = (event: KeyboardEvent) => {
                    if (event.defaultPrevented) return;
                    const target = targetOf(event);
                    if (!target) return;
                    if (parts.some((part) => part.keydown?.(event, target))) {
                        event.preventDefault();
                        return;
                    }
                    if (
                        (target.part === "cell" ||
                            target.part === "header-cell") &&
                        tableKey(event, target)
                    ) {
                        event.preventDefault();
                    }
                };
                const onFocusIn = (event: FocusEvent) => {
                    const target = targetOf(event);
                    const onTable =
                        target?.part === "cell" ||
                        target?.part === "header-cell";
                    let changed = onTable !== hasFocus;
                    hasFocus = onTable;
                    if (onTable && target) {
                        const current = active();
                        const g = grid();
                        const stop = stopAt(
                            g,
                            target.rowIndex,
                            target.colIndex,
                        );
                        // a stop focused by pointer or by the app: the anchor moves to it (kept
                        // where it was when that is inside it)
                        if (
                            stop &&
                            pending !== "stop" &&
                            (current?.rowIndex !== stop.rowIndex ||
                                current.colIndex !== stop.colIndex)
                        ) {
                            anchor = anchorOf(g, target);
                            changed = true;
                        }
                    }
                    if (changed) views.emit();
                };
                const onFocusOut = (event: FocusEvent) => {
                    const next = event.relatedTarget as Node | null;
                    if (hasFocus && !(next && element.contains(next))) {
                        hasFocus = false;
                        views.emit();
                    }
                };
                // a press is the user's: a focus still waiting for a render gives way to it
                const onPress = () => {
                    pending = undefined;
                };
                element.addEventListener("pointerdown", onPress);
                element.addEventListener("keydown", onKey);
                element.addEventListener("focusin", onFocusIn);
                element.addEventListener("focusout", onFocusOut);
                const detachParts = [
                    base.subscribe(onCommit),
                    base.use(noteFocus),
                    ...parts.map((part) => part.attach?.(element)),
                ];
                return () => {
                    element.removeEventListener("pointerdown", onPress);
                    element.removeEventListener("keydown", onKey);
                    element.removeEventListener("focusin", onFocusIn);
                    element.removeEventListener("focusout", onFocusOut);
                    for (const detach of detachParts) detach?.();
                    root = undefined;
                    hasFocus = false;
                };
            },
        }),
    };
    return Object.freeze(engine) as unknown as PivotTableEngine<FeaturesOf<M>>;
}
