// The drag-and-drop feature (D10): a field moved between the areas of the field list and within
// one, by pointer or by keyboard, through `field.move` (onto the rows or the columns at an index,
// or out of both) or `value.add` (a field dropped on the values: `sum` for a number field, else
// `count`), one commit at the drop. Pointer Events with the pointer captured on the root; every
// area's and item's rect is measured once, when the drag starts, so a pointer move reads no layout;
// the place is worked out once an animation frame of the root's `defaultView`. A place is offered
// only when `model.can` accepts its command (a middleware's veto hides the indicator). By keyboard
// on a field: Space grabs, the arrows go through every place the field may take across the areas
// in order (refused places skipped; in RTL ArrowLeft goes on and ArrowRight back, the direction
// read once at the grab), Enter or Space drops, Escape cancels, Tab cancels and leaves. Every step
// is announced as data. The presentation (D14) is structural style from the same rects: the drop
// indicator's line in its area (`style-by` `drop-indicator`, worked out again only when the place
// changes) and, during a pointer drag, the drag preview's transform (`style-by` `drag-preview`),
// moved once a frame through the `"drag-preview"` view key, which only the preview subscribes to.
import type { AreaName } from "../../attributes/part-attributes";
import type { CommandResult } from "../../commands/command-types";
import type { DropPlace } from "../../engine/engine-types";
import {
    DRAGGABLE_STYLE,
    dragPreviewStyle,
    dropLineStyle,
    type StructuralStyle,
} from "../../engine/structural-style";
import { defineFeature } from "../define-feature";
import type { Feature, NoKeys } from "../feature-types";
import { type DropLine, dropLine, type Rect } from "./drop-line";

// results built here, not imported from the root's modules: the entry shares little with the root
const ok = (field: string): CommandResult => ({ ok: true, value: { field } });
const refused = (message: string): CommandResult => ({
    ok: false,
    error: { code: "refused", message },
});

/** The areas in the keyboard's order. */
const AREAS: readonly AreaName[] = ["unused", "rows", "cols", "values"];

const AREA = '[data-pivot-table-part="area"]';
const ITEM = '[data-pivot-table-part="field"],[data-pivot-table-part="value"]';
const FIELD = '[data-pivot-table-part="field"]';

/** A drag in progress (`engine.get("drag")`). */
export interface DragState {
    /** the field dragged */
    readonly field: string;
    /** the area it comes from */
    readonly from: AreaName;
    readonly keyboard: boolean;
    /** where it would drop (null: over no place the model accepts, the indicator hidden) */
    readonly to: DropPlace | null;
}

/** The options of `dragAndDrop()`. */
export interface DragAndDropOptions {
    /** how far (px) a press moves before it is a drag (default 3) */
    readonly threshold?: number;
}

/** The feature's engine actions. */
export interface DragAndDropRun {
    /** grabs a field, as Space does on it */
    grab: { field: string };
    /** drops the drag where it is */
    drop: undefined;
    /** cancels the drag: nothing is committed */
    "cancel-drag": undefined;
}

/** The feature's engine reads. */
export interface DragAndDropGet {
    drag: { payload: undefined; result: DragState | null };
}

/** The drag and drop of the fields between the areas, by pointer and keyboard. */
export function dragAndDrop(
    options: DragAndDropOptions = {},
): Feature<NoKeys, NoKeys, NoKeys, DragAndDropRun, DragAndDropGet> {
    return defineFeature<{ run: DragAndDropRun; engineGet: DragAndDropGet }>({
        name: "dragAndDrop",
        engine(kit) {
            const { model } = kit;
            let drag: DragState | null = null;
            let areas: Rect[] = [];
            let items: Rect[] = [];
            let rtl = false;
            let frame = 0;
            let point = { x: 0, y: 0 };
            /** where the preview's corner is from the pointer (the press in the field's rect) */
            let offset = { x: 0, y: 0 };
            /** the point the preview shows, taken once a frame */
            let shown = point;
            /** the indicator's line for the place it was worked out for */
            let line:
                | {
                      readonly to: DropPlace;
                      readonly line: DropLine;
                      readonly record: StructuralStyle;
                  }
                | undefined;
            let stop: (() => void) | undefined;
            const view = () => kit.root()?.ownerDocument.defaultView;

            /** The fields an area lists now (the values area: the values' ids). */
            const listOf = (area: AreaName): readonly string[] => {
                const doc = model.get("pivot-table-json");
                if (area === "rows" || area === "cols") return doc[area];
                if (area === "values") return doc.values.map((v) => v.id);
                return model
                    .get("fields")
                    .filter((f) => f.place === "unused")
                    .map((f) => f.name);
            };
            const areaOf = (field: string): AreaName | undefined => {
                const info = model.get("fields").find((f) => f.name === field);
                return info?.place;
            };
            /** The command a drop at `to` runs. */
            const command = (
                field: string,
                to: DropPlace,
            ): [string, object] => {
                if (to.area !== "values") {
                    return ["field.move", { field, to }];
                }
                const info = model.get("fields").find((f) => f.name === field);
                const sum =
                    info?.datatype === "number" &&
                    model.get("aggregators").some((a) => a.id === "sum");
                return [
                    "value.add",
                    {
                        aggregator: sum ? "sum" : "count",
                        fields: sum ? [field] : [],
                        index: to.index,
                    },
                ];
            };
            const allowed = (field: string, to: DropPlace) => {
                const [name, payload] = command(field, to);
                return model.can(name as "field.move", payload as never);
            };
            const same = (a: DropPlace | null, b: DropPlace | null) =>
                a?.area === b?.area && a?.index === b?.index;
            /** Points the drag at a place (none: null), telling the view and the app on a change. */
            const update = (to: DropPlace | null) => {
                if (!drag || same(to, drag.to)) return;
                drag = { ...drag, to };
                kit.changed();
                kit.announce({ kind: "drag-over", field: drag.field, to });
            };
            /** Every place the dragged field may take, in the areas' order (the keyboard's stops). */
            const places = (): DropPlace[] => {
                if (!drag) return [];
                const { field } = drag;
                const all: DropPlace[] = [];
                for (const area of AREAS) {
                    if (area === "unused") {
                        all.push({ area, index: 0 });
                        continue;
                    }
                    const length = listOf(area).filter(
                        (each) => each !== field,
                    ).length;
                    for (let i = 0; i <= length; i++)
                        all.push({ area, index: i });
                }
                return all.filter(
                    (place) =>
                        same(place, startPlace()) || allowed(field, place),
                );
            };
            /** Where the dragged field is now: its own place, a drop there changing nothing. */
            const startPlace = (): DropPlace | null => {
                if (!drag) return null;
                const { field, from } = drag;
                if (from === "unused") return { area: "unused", index: 0 };
                return { area: from, index: listOf(from).indexOf(field) };
            };
            const step = (by: number) => {
                if (!drag) return;
                const all = places();
                const at = all.findIndex((place) =>
                    same(place, drag?.to ?? null),
                );
                const next =
                    all[Math.min(Math.max(at + by, 0), all.length - 1)];
                if (next) update(next);
            };
            const start = (field: string, keyboard: boolean) => {
                drag = {
                    field,
                    from: areaOf(field) ?? "unused",
                    keyboard,
                    to: null,
                };
                kit.announce({ kind: "grab", field });
                kit.changed();
            };
            const end = (commit: boolean): CommandResult => {
                if (!drag) return refused("no drag");
                line = undefined;
                const { field, to, keyboard } = drag;
                if (frame) view()?.cancelAnimationFrame(frame);
                frame = 0;
                stop?.();
                stop = undefined;
                let result = ok(field);
                const moved = commit && to && !same(to, startPlace());
                if (moved) {
                    const [name, payload] = command(field, to);
                    result = model.run(name as "field.move", payload as never);
                }
                drag = null;
                kit.changed();
                kit.announce({
                    kind: commit && to && result.ok ? "drop" : "cancel",
                    field,
                    to: commit ? to : null,
                });
                // the field keeps the focus where it went (a value added leaves it in its area)
                if (keyboard && result.ok) kit.focusField(field);
                return result;
            };
            const grab = (field: string, dry: boolean): CommandResult => {
                if (drag || !areaOf(field)) {
                    return refused(`"${field}" cannot be grabbed`);
                }
                if (!dry) {
                    // the rects (the indicator's line) and the direction, read once at the grab
                    const root = kit.root();
                    if (root) measure(root);
                    start(field, true);
                    update(startPlace());
                }
                return ok(field);
            };
            const finish = (commit: boolean, dry: boolean) =>
                !drag ? refused("no drag") : dry ? ok(drag.field) : end(commit);

            /**
             * The place under a point, from the rects measured at the start: the area there, and in
             * it the index before the first item (but the dragged field) the point comes before in
             * reading order (a row of items above it, or the same row and its inline start side).
             */
            const placeAt = (x: number, y: number): DropPlace | null => {
                const area = areas.find(
                    (r) =>
                        x >= r.left &&
                        x < r.right &&
                        y >= r.top &&
                        y < r.bottom,
                );
                if (!area) return null;
                if (area.area === "unused") return { area: "unused", index: 0 };
                let index = 0;
                for (const item of items) {
                    if (item.area !== area.area || item.item === drag?.field) {
                        continue;
                    }
                    const middle = (item.left + item.right) / 2;
                    const before =
                        item.bottom <= y ||
                        (item.top <= y && (rtl ? middle > x : middle < x));
                    if (before) index++;
                }
                return { area: area.area, index };
            };
            const onFrame = () => {
                frame = 0;
                if (!drag) return;
                const to = placeAt(point.x, point.y);
                update(
                    to && (same(to, startPlace()) || allowed(drag.field, to))
                        ? to
                        : null,
                );
                if (shown !== point) {
                    shown = point;
                    kit.changed("drag-preview");
                }
            };
            /** The indicator's line in `area`, while the drag points there (kept per place). */
            const lineIn = (area: AreaName) => {
                const to = drag?.to;
                if (!drag || !to || to.area !== area) return undefined;
                if (line?.to !== to) {
                    const rect = areas.find((r) => r.area === area);
                    if (!rect) return undefined;
                    const found = dropLine(
                        rect,
                        items.filter((r) => r.area === area),
                        drag.field,
                        to.index,
                        rtl,
                    );
                    line = { to, line: found, record: dropLineStyle(found) };
                }
                return line;
            };
            const measure = (root: HTMLElement) => {
                const rectOf = (
                    element: Element,
                    area: AreaName,
                    item?: string,
                ) => {
                    const { top, bottom, left, right } =
                        element.getBoundingClientRect();
                    return { area, item, top, bottom, left, right };
                };
                areas = [];
                items = [];
                for (const element of root.querySelectorAll(AREA)) {
                    const area = element.getAttribute("data-area") as AreaName;
                    areas.push(rectOf(element, area));
                    for (const item of element.querySelectorAll(ITEM)) {
                        items.push(
                            rectOf(
                                item,
                                area,
                                item.getAttribute("data-field") ??
                                    item.getAttribute("data-value-id") ??
                                    undefined,
                            ),
                        );
                    }
                }
                rtl =
                    root.ownerDocument.defaultView?.getComputedStyle(root)
                        .direction === "rtl";
            };
            /** The press in the dragged field's rect: the preview keeps it under the pointer. */
            const grabbedAt = (field: string, x: number, y: number) => {
                const rect = items.find(
                    (r) => r.item === field && r.area !== "values",
                );
                offset = rect
                    ? { x: x - rect.left, y: y - rect.top }
                    : { x: 0, y: 0 };
            };
            const press = (event: PointerEvent, field: string) => {
                if (drag || event.button !== 0 || !event.isPrimary) return;
                // a press that never ended (released outside the root) ends now
                stop?.();
                stop = undefined;
                const root = kit.root();
                const host = view();
                if (!root || !host || !areaOf(field)) return;
                const { pointerId, clientX, clientY } = event;
                const threshold = options.threshold ?? 3;
                const onMove = (move: PointerEvent) => {
                    if (move.pointerId !== pointerId) return;
                    point = { x: move.clientX, y: move.clientY };
                    if (!drag) {
                        if (
                            Math.hypot(
                                move.clientX - clientX,
                                move.clientY - clientY,
                            ) < threshold
                        ) {
                            return;
                        }
                        // the start: every area's and item's rect, measured once
                        measure(root);
                        grabbedAt(field, clientX, clientY);
                        shown = point;
                        root.setPointerCapture?.(pointerId);
                        start(field, false);
                    }
                    if (!frame) frame = host.requestAnimationFrame(onFrame);
                };
                const onUp = (up: PointerEvent) => {
                    if (up.pointerId !== pointerId) return;
                    if (drag) {
                        if (frame) {
                            host.cancelAnimationFrame(frame);
                            onFrame();
                        }
                        end(true);
                    } else stop?.();
                };
                const onCancel = () => (drag ? end(false) : stop?.());
                const listeners: [string, EventListener][] = [
                    ["pointermove", onMove as EventListener],
                    ["pointerup", onUp as EventListener],
                    ["pointercancel", onCancel],
                    ["lostpointercapture", onCancel],
                ];
                for (const [type, listener] of listeners) {
                    root.addEventListener(type, listener);
                }
                stop = () => {
                    for (const [type, listener] of listeners) {
                        root.removeEventListener(type, listener);
                    }
                    if (root.hasPointerCapture?.(pointerId)) {
                        root.releasePointerCapture(pointerId);
                    }
                };
            };

            return {
                run: {
                    grab: ({ field }, dry) => grab(field, dry),
                    drop: (_, dry) => finish(true, dry),
                    "cancel-drag": (_, dry) => finish(false, dry),
                },
                get: { drag: () => drag },
                keydown(event, target) {
                    if (!drag) {
                        return (
                            target.part === "field" &&
                            event.key === " " &&
                            grab(target.field, false).ok
                        );
                    }
                    if (!drag.keyboard) {
                        if (event.key === "Escape") end(false);
                        return event.key === "Escape";
                    }
                    switch (event.key) {
                        case "ArrowUp":
                        case "ArrowDown":
                            step(event.key === "ArrowUp" ? -1 : 1);
                            return true;
                        case "ArrowLeft":
                        case "ArrowRight":
                            // the inline direction: mirrored in RTL (read at the grab)
                            step((event.key === "ArrowLeft") === rtl ? 1 : -1);
                            return true;
                        case "Enter":
                        case " ":
                            end(true);
                            return true;
                        case "Escape":
                        case "Tab":
                            end(false);
                            // Tab leaves: the browser moves the focus on
                            return event.key === "Escape";
                        default:
                            return false;
                    }
                },
                styleOf(request) {
                    if (request.part === "field") return DRAGGABLE_STYLE;
                    if (request.part === "drop-indicator") {
                        return lineIn(request.area)?.record;
                    }
                    if (
                        request.part === "drag-preview" &&
                        drag &&
                        !drag.keyboard
                    ) {
                        return dragPreviewStyle(
                            shown.x - offset.x,
                            shown.y - offset.y,
                        );
                    }
                    return undefined;
                },
                attach(element) {
                    const onPress = (event: PointerEvent) => {
                        const field = (event.target as Element | null)
                            ?.closest?.(FIELD)
                            ?.getAttribute("data-field");
                        if (field) press(event, field);
                    };
                    element.addEventListener("pointerdown", onPress);
                    return () => {
                        element.removeEventListener("pointerdown", onPress);
                        // detached mid-drag: cancelled, nothing committed
                        if (drag) end(false);
                        stop?.();
                        stop = undefined;
                    };
                },
                attributes(part, payload, attributes) {
                    if (part === "field") {
                        // a field is a tab stop of its own: Space grabs it
                        attributes.tabindex = 0;
                    }
                    if (!drag) return;
                    const { field, to } = drag;
                    if (
                        part === "field" &&
                        (payload as { field?: string }).field === field
                    ) {
                        attributes["data-dragging"] = "";
                    }
                    if (part === "root") attributes["data-dragging"] = "";
                    const area = (payload as { area?: AreaName } | undefined)
                        ?.area;
                    if (part === "area" && to && to.area === area) {
                        attributes["data-drop-target"] = "";
                    }
                    if (part === "drop-indicator" && to && to.area === area) {
                        attributes["data-index"] = to.index;
                        attributes["data-orientation"] =
                            lineIn(area)?.line.orientation;
                    }
                    if (part === "drag-preview") {
                        attributes["data-field"] = field;
                        attributes["data-area"] = drag.from;
                    }
                },
            };
        },
    });
}
