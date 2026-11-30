// A feature (`../guidelines/architecture/features.md`, D10): a plain object made by a factory on its
// own subpath (`dragAndDrop()`, `virtualization()`), given to the model once, at creation. Each
// engine on the model sets the feature up with its kit, and the feature contributes at named hook
// points: engine actions and reads, a key before the table's own, its attributes and structural
// styles on the parts, where the focus may go and how far a page key moves, and the root's events.
// The verbs are typed with the keys the features add (types only, no bytes).
import type {
    MutableAttributes,
    PartAttributes,
    PartName,
} from "../attributes/part-attributes";
import type { TableGrid } from "../attributes/table-grid";
import type { CommandResult } from "../commands/command-types";
import type {
    Announcement,
    GridPosition,
    StyleRequest,
    ViewKey,
} from "../engine/engine-types";
import type { StructuralStyle } from "../engine/structural-style";
import type { PivotTableModel } from "../model/pivot-table-model";

/** What the engine lends a feature, read at the event (never a snapshot). */
export interface EngineKit {
    readonly model: PivotTableModel;
    /** the root element while attached */
    root(): HTMLElement | undefined;
    /** the table as a grid now */
    grid(): TableGrid;
    /** focuses the stop covering a position (now, or after the adapter's next render) */
    focus(position: GridPosition): void;
    /** focuses a field of the field list (now, or after the adapter's next render) */
    focusField(field: string): void;
    /**
     * tells the adapters the view changed (they read their parts again); with a key, only the
     * parts subscribed to it read again (the drag preview's point)
     */
    changed(key?: ViewKey): void;
    announce(announcement: Announcement): void;
}

/**
 * What a key was pressed on: a stop of the table, a field or a value of the field list, or anything
 * else inside the root (a drag's Escape is heard wherever the focus is).
 */
export type KeyTarget =
    | ({ readonly part: "cell" | "header-cell" } & GridPosition)
    | { readonly part: "field"; readonly field: string }
    | { readonly part: "value"; readonly valueId: string }
    | { readonly part: "root" };

/** A feature's action handlers, each typed by its payload in `Run` (an action → its payload). */
export type FeatureRunHandlers<Run extends object> = {
    readonly [K in keyof Run]: (payload: Run[K], dry: boolean) => CommandResult;
};

/** A feature's read handlers, typed by `EngineGet` (a read → `{ payload, result }`). */
export type FeatureGetHandlers<EngineGet extends object> = {
    readonly [K in keyof EngineGet]: EngineGet[K] extends {
        payload: infer P;
        result: infer R;
    }
        ? (payload: P) => R
        : never;
};

/**
 * What a feature gives one engine: every hook optional. `Run` and `EngineGet` are the keys it adds
 * (`defineFeature`'s `run` and `engineGet`): its handlers take their payloads from them.
 */
export interface FeatureEngine<
    Run extends object = Record<string, never>,
    EngineGet extends object = Record<
        string,
        { payload: never; result: unknown }
    >,
> {
    /** each action runs, or with `dry` only says what it would do */
    readonly run?: FeatureRunHandlers<Run>;
    readonly get?: FeatureGetHandlers<EngineGet>;
    readonly is?: Readonly<Record<string, (payload: never) => boolean>>;
    /** a key on a stop, a field or a value, before the table's own keys: `true` when taken */
    keydown?(event: KeyboardEvent, target: KeyTarget): boolean;
    /** adds its state to a part's attributes (`payload` is the attribute key's) */
    attributes?(
        part: PartName,
        payload: unknown,
        attributes: MutableAttributes,
        base: PartAttributes,
    ): void;
    /** a part's structural style */
    styleOf?(request: StyleRequest): StructuralStyle | undefined;
    /** the focus is moving to a stop: bring it into view (a window scrolls to it) */
    reveal?(position: GridPosition): void;
    /** where the tab stop is while the active stop is not rendered (out of a window) */
    tabStop?(active: GridPosition): GridPosition;
    /** how many rows PageUp and PageDown move (a window's rows in view) */
    pageSize?(): number | undefined;
    /** after the adapter's render (`engine.adapter.flush()`): measure what is new */
    rendered?(): void;
    /** the root element attached; returns what undoes it */
    attach?(root: HTMLElement): () => void;
}

/**
 * A feature: its factory name, the features it builds on, its engine part, and the types of the
 * keys it adds: on the model (`Commands` maps a command to `{ payload, result }`, `Get` a read to
 * `{ payload, result }`, `Is` a question to its payload) and on the engine (`Run` an action to its
 * payload, `EngineGet` a read to `{ payload, result }`).
 */
export interface Feature<
    Commands extends object = object,
    Get extends object = object,
    Is extends object = object,
    Run extends object = object,
    EngineGet extends object = object,
> {
    readonly name: string;
    /** the features it needs, by name: a missing one fails at creation */
    readonly requires?: readonly string[];
    /** sets the feature up for one engine */
    readonly engine?: (kit: EngineKit) => FeatureEngine;
    /** type only */
    readonly types?: {
        readonly commands: Commands;
        readonly get: Get;
        readonly is: Is;
        readonly run: Run;
        readonly engineGet: EngineGet;
    };
}

/** The keys of a kind a feature adds none of (`object` would absorb the others' in a union). */
export type NoKeys = Record<never, never>;

/** Any feature. */
export type AnyFeature = Feature<object, object, object, object, object>;

type Union<U> = (U extends unknown ? (x: U) => void : never) extends (
    x: infer I,
) => void
    ? I
    : never;

/** The commands the features of a list add. */
export type FeatureCommandsOf<F extends readonly AnyFeature[]> = Union<
    F[number] extends infer X
        ? X extends Feature<infer C, object, object, object, object>
            ? C
            : never
        : never
>;

/** The `get` keys the features of a list add. */
export type FeatureGetOf<F extends readonly AnyFeature[]> = Union<
    F[number] extends infer X
        ? X extends Feature<object, infer G, object, object, object>
            ? G
            : never
        : never
>;

/** The `is` keys the features of a list add. */
export type FeatureIsOf<F extends readonly AnyFeature[]> = Union<
    F[number] extends infer X
        ? X extends Feature<object, object, infer I, object, object>
            ? I
            : never
        : never
>;

/** The engine actions the features of a list add. */
export type FeatureRunOf<F extends readonly AnyFeature[]> = Union<
    F[number] extends infer X
        ? X extends Feature<object, object, object, infer R, object>
            ? R
            : never
        : never
>;

/** The engine reads the features of a list add. */
export type FeatureEngineGetOf<F extends readonly AnyFeature[]> = Union<
    F[number] extends infer X
        ? X extends Feature<object, object, object, object, infer G>
            ? G
            : never
        : never
>;
