// The drag tests' layout and events (packages/react's, shared by the drag and render-count suites):
// jsdom lays nothing out, so each area is a strip and its items boxes in a row, and the engine's
// frames run when a test says so.
import { vi } from "vitest";
import { AREAS } from "./pivot-table";

let frames: FrameRequestCallback[] = [];

/** A layout for jsdom: each area a strip 100px high, its items 50px wide, 60px apart. */
export function layOutAreas(): void {
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(
        function layout(this: Element) {
            const area = this.closest('[data-pivot-table-part="area"]');
            const top =
                AREAS.indexOf(area?.getAttribute("data-area") as never) * 100;
            if (this === area || !area) {
                return {
                    top,
                    bottom: top + 100,
                    left: 0,
                    right: 600,
                } as DOMRect;
            }
            const j = [...area.children].indexOf(this);
            return {
                top: top + 10,
                bottom: top + 40,
                left: 10 + j * 60,
                right: 60 + j * 60,
            } as DOMRect;
        },
    );
    frames = [];
    vi.spyOn(window, "requestAnimationFrame").mockImplementation((cb) => {
        frames.push(cb);
        return frames.length;
    });
    vi.spyOn(window, "cancelAnimationFrame").mockImplementation(() => {});
}

/** Runs the frames requested so far. */
export function runFrames(): void {
    const now = frames;
    frames = [];
    for (const cb of now) cb(0);
}

/** A primary pointer event at a point. */
export function pointer(type: string, target: Element, x: number, y: number) {
    target.dispatchEvent(
        new PointerEvent(type, {
            bubbles: true,
            clientX: x,
            clientY: y,
            pointerId: 1,
            isPrimary: true,
            button: 0,
        }),
    );
}
