// The sizes of an axis' lines (D10), in pixels: pure math, no DOM. A line is given a fixed size, or
// an estimate until it is measured; a measured size is kept by the line's identity (its kind, key
// and value), so a line that goes away and comes back (a group collapsed and expanded, a filter
// cleared) is not measured again. The offsets are prefix sums, rebuilt only when the lines or a
// size change; the line at an offset is a binary search.

/** The window of one axis: the lines rendered, and the spacers standing for the rest. */
export interface AxisWindow {
    /** the first line rendered, and past the last */
    readonly start: number;
    readonly end: number;
    /** the size (px) of the lines before `start`, and after `end` */
    readonly before: number;
    readonly after: number;
    /** every line's size, summed */
    readonly total: number;
}

/** What the window of an axis is computed from. */
export interface AxisView {
    /** the scroll offset along the axis (px) */
    readonly offset: number;
    /** the viewport's size along the axis (px), the sticky headers left out */
    readonly size: number;
    /** how many lines past each edge are rendered */
    readonly overscan: number;
}

/** The sizes of one axis: measured sizes by line id, and the offsets of the lines now. */
export class AxisSizes {
    private readonly measured = new Map<string, number>();
    private ids: readonly string[] = [];
    private offsets = new Float64Array(1);
    private dirty = true;

    constructor(
        private readonly fixed: number | undefined,
        private readonly estimate: number,
    ) {}

    /** The lines now, by id (the same array: nothing to do). */
    setLines(ids: readonly string[]): void {
        if (ids === this.ids) return;
        this.ids = ids;
        this.dirty = true;
    }

    /** Whether a line still needs measuring. */
    needs(id: string): boolean {
        return this.fixed === undefined && !this.measured.has(id);
    }

    /** Keeps a measured size (0, a layout-less render, is not one); true when it changed. */
    measure(id: string, size: number): boolean {
        if (!(size > 0) || this.measured.get(id) === size) return false;
        this.measured.set(id, size);
        this.dirty = true;
        return true;
    }

    private build(): Float64Array {
        if (this.dirty) {
            const offsets = new Float64Array(this.ids.length + 1);
            for (let i = 0; i < this.ids.length; i++) {
                const id = this.ids[i] as string;
                offsets[i + 1] =
                    (offsets[i] as number) +
                    (this.fixed ?? this.measured.get(id) ?? this.estimate);
            }
            this.offsets = offsets;
            this.dirty = false;
        }
        return this.offsets;
    }

    /** Where line `index` starts (`offsetOf(count)` is the total). */
    offsetOf(index: number): number {
        const offsets = this.build();
        return offsets[Math.min(Math.max(index, 0), offsets.length - 1)] ?? 0;
    }

    /** The line covering an offset (clamped to the lines). */
    indexAt(offset: number): number {
        const offsets = this.build();
        let low = 0;
        let high = offsets.length - 2;
        while (low < high) {
            const mid = (low + high + 1) >> 1;
            if ((offsets[mid] as number) <= offset) low = mid;
            else high = mid - 1;
        }
        return Math.max(low, 0);
    }

    /** The window of the lines in view, with `overscan` lines past each edge. */
    windowOf(view: AxisView): AxisWindow {
        const count = this.ids.length;
        const total = this.offsetOf(count);
        if (count === 0) {
            return { start: 0, end: 0, before: 0, after: 0, total };
        }
        const first = this.indexAt(view.offset);
        const last = this.indexAt(view.offset + Math.max(view.size, 0) - 0.5);
        const start = Math.max(0, first - view.overscan);
        const end = Math.min(count, last + 1 + view.overscan);
        return {
            start,
            end,
            before: this.offsetOf(start),
            after: total - this.offsetOf(end),
            total,
        };
    }

    /** The scroll offset that brings line `index` into a view (`nearest`: as little as it takes). */
    revealOffset(index: number, view: AxisView): number {
        const start = this.offsetOf(index);
        const end = this.offsetOf(index + 1);
        if (start < view.offset) return Math.floor(start);
        if (end > view.offset + view.size) {
            return Math.max(0, Math.min(Math.ceil(end - view.size), start));
        }
        return view.offset;
    }
}
