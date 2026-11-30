// The engine's keys (D6, D7) and what it tells the app, typed together with the installed
// features'. Types cost no bytes.
import type { AreaName, AttributesGetMap } from "../attributes/part-attributes";
import type { Axis, KeyPath } from "../document/pivot-table-types";
import type { StructuralStyle } from "./structural-style";

/** A place in the field list a field may take: an area and an index in it. */
export interface DropPlace {
    readonly area: AreaName;
    readonly index: number;
}

/**
 * What the engine tells the app's live region, as data (no text): a command committed (`kind` is
 * its name: `group.toggle`, `field.move`, `filter.set`, ...) with what it was about, or a drag's
 * step (`grab`, `drag-over`, `drop`, `cancel`, from `dragAndDrop()`).
 */
export interface Announcement {
    readonly kind: string;
    readonly field?: string;
    readonly axis?: Axis;
    readonly key?: KeyPath;
    readonly valueId?: string;
    /** a group's state after a collapse command */
    readonly collapsed?: boolean;
    /** where a drag would drop (`drag-over`) or dropped (`drop`); null over no valid place */
    readonly to?: DropPlace | null;
}

/** A grid position: a row and a column index (0-based, from the table's top start). */
export interface GridPosition {
    readonly rowIndex: number;
    readonly colIndex: number;
}

/** What a structural style is asked for. */
export type StyleRequest =
    | { readonly part: "head" | "corner" }
    | {
          readonly part: "header-cell";
          readonly axis: Axis;
          readonly index: number;
      }
    | { readonly part: "field"; readonly field: string }
    /** the line of a drag's place in an area (with `dragAndDrop()`, while it points there) */
    | { readonly part: "drop-indicator"; readonly area: AreaName }
    /** where the drag preview is (with `dragAndDrop()`, during a pointer drag) */
    | { readonly part: "drag-preview" }
    | {
          readonly part: "spacer";
          readonly axis: Axis;
          readonly side: "before" | "after";
      };

/**
 * A view key: a change only the parts that subscribe to it hear (`engine.adapter.subscribe(listener,
 * key)`), beside the view changes every part hears. `"drag-preview"`: the pointer moved during a
 * pointer drag (once an animation frame), which only the drag preview follows.
 */
export type ViewKey = "drag-preview";

/** The engine's own actions: each one's payload. */
export interface EngineRunMap {
    /** focuses the stop covering a grid position and makes it the table's tab stop */
    focus: GridPosition;
}

/** The engine's own reads: the model's part attributes with the view's state, and more. */
export type EngineGetMap = {
    [K in keyof AttributesGetMap as K extends `${string}attributes${string}`
        ? K
        : never]: AttributesGetMap[K];
} & {
    /** the stop that is the table's tab stop (the roving focus): its first row and column */
    active: { payload: undefined; result: GridPosition | null };
    /**
     * a part's structural style (the features': sticky headers, spacers, a draggable field, a drop
     * indicator's line, the drag preview's position)
     */
    "style-by": {
        payload: StyleRequest;
        result: StructuralStyle | undefined;
    };
};

/** The engine's own questions: none (the verb is there for the features'). */
export type EngineIsMap = Record<never, never>;
