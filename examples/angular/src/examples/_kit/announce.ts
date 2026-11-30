// The announcements in words, for a live region: the engine announces what happened as data (a
// command, a drag's step), never text, so what a screen reader hears is the app's. Copy this file
// and change the words freely.
import type { Announcement } from "@fragiola/pivot-table-angular";
import { AREA_LABELS, fieldLabel, keyLabel } from "./fields";

/** Where a field would go, or went: `Rows, position 2`. */
function placeOf(to: Announcement["to"]): string {
    return to
        ? `${AREA_LABELS[to.area]}, position ${to.index + 1}`
        : "no place here";
}

/** What the live region says for an announcement, or nothing for a step it keeps quiet about. */
export function announcementText(
    announcement: Announcement,
    /** the document's fields by axis: a group's key is labelled by its fields */
    axes: { rows: readonly string[]; cols: readonly string[] },
): string | undefined {
    const { kind, field, to, axis, key, collapsed } = announcement;
    const name = field === undefined ? "" : fieldLabel(field);
    switch (kind) {
        case "grab":
            return `${name} grabbed. Use the arrow keys to move it, Enter to drop, Escape to cancel.`;
        case "drag-over":
            return `${name}: ${placeOf(to)}.`;
        case "drop":
            return `${name} dropped in ${placeOf(to)}.`;
        case "cancel":
            return `${name}: move cancelled.`;
        case "field.move":
            return `${name} moved.`;
        case "group.toggle":
        case "group.set-collapsed": {
            if (!axis || !key) return undefined;
            const label = keyLabel(
                axes[axis][key.length - 1],
                key.at(-1) ?? null,
            );
            return `${label} ${collapsed ? "collapsed" : "expanded"}.`;
        }
        case "groups.collapse-all":
            return "Every group collapsed.";
        case "groups.expand-all":
            return "Every group expanded.";
        case "filter.toggle-value":
        case "filter.only":
        case "filter.set":
            return `${name} filtered.`;
        case "filter.clear":
            return field === undefined
                ? "Filters cleared."
                : `${name} filter cleared.`;
        case "order.set":
            return "Order changed.";
        default:
            return undefined;
    }
}
