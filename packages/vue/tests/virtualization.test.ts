// Virtualization (`virtualization()` on `/virtualization`) as the Vue parts render it: only the
// window's row lines and column lines, spacers standing for the rest, sticky head and row headers
// by structural style, ARIA counts and indexes, the window following a scroll and the focus, and
// `useVirtualWindow`. A scroll inside the window renders nothing.
import { fireEvent } from "@testing-library/dom";
import { describe, expect, it } from "vitest";
import { createPivotTableModel } from "../src/index";
import { useVirtualWindow, virtualization } from "../src/virtualization";
import { App, at, mountApp, parts, view } from "./pivot-table";
import { COUNTER, countRenders, flush } from "./render-counter";

/** Notes each window it is rendered with. */
const Probe = view<{ seen: string[] }>("Probe", `<i v-if="note(window)" />`, {
    props: ["seen"],
    setup: (props) => ({
        window: useVirtualWindow(),
        note: (window: { rows: { start: number; end: number } } | null) => {
            props.seen.push(`${window?.rows.start}-${window?.rows.end}`);
            return false;
        },
    }),
});

const Probed = view(
    "Probed",
    `<App :model="model"><Probe :seen="seen" /></App>`,
    { props: ["model", "seen"], components: { App, Probe } },
);

/** 500 row keys by 40 column keys. */
const RECORDS = Array.from({ length: 500 }, (_, r) =>
    Array.from({ length: 40 }, (_, c) => ({ r, c })),
).flat();

async function setup() {
    const model = createPivotTableModel(
        {
            version: 1,
            rows: ["r"],
            cols: ["c"],
            values: [{ id: "n", aggregator: "count" }],
        },
        {
            records: RECORDS,
            features: [
                virtualization({
                    rowSize: 20,
                    colSize: 100,
                    overscan: 2,
                    initialViewport: { width: 1000, height: 400 },
                }),
            ],
        },
    );
    const seen: string[] = [];
    await mountApp({ model, seen }, { component: Probed, mixins: [COUNTER] });
    return { model, seen, root: parts("root")[0] as HTMLElement };
}

const bodyRows = () =>
    [...document.querySelectorAll('tbody [data-pivot-table-part="row"]')].map(
        (row) => Number(row.getAttribute("data-row-index")),
    );

describe("virtualization", () => {
    it("renders the window's lines between spacers, with ARIA counts and sticky headers", async () => {
        const { seen } = await setup();
        const rows = bodyRows();
        expect(rows.length).toBeGreaterThan(10);
        expect(rows.length).toBeLessThan(40);
        expect(rows[0]).toBe(1);
        const table = parts("table")[0] as HTMLElement;
        expect(table.getAttribute("aria-rowcount")).toBe("502");
        expect(table.getAttribute("aria-colcount")).toBe("42");
        const spacers = parts("spacer");
        const rowSpacers = spacers.filter(
            (spacer) => spacer.dataset.axis === "rows",
        );
        expect(rowSpacers.map((spacer) => spacer.tagName)).toEqual([
            "TR",
            "TR",
        ]);
        expect(rowSpacers[1]?.style.blockSize).toBe(
            `${(501 - rows.length) * 20}px`,
        );
        expect(
            spacers.every(
                (spacer) => spacer.getAttribute("aria-hidden") === "true",
            ),
        ).toBe(true);
        // a column window too: a spacer cell before and after it in every row
        const cells = parts("row")[1]?.querySelectorAll(
            '[data-pivot-table-part="cell"]',
        );
        expect(cells?.length).toBeLessThan(20);
        expect(
            parts("row")[1]?.lastElementChild?.getAttribute(
                "data-pivot-table-part",
            ),
        ).toBe("spacer");
        expect(parts("head")[0]?.style.position).toBe("sticky");
        expect(at(1, 0)?.style.position).toBe("sticky");
        expect(at(1, 0)?.getAttribute("aria-colindex")).toBe("1");
        expect(parts("row")[1]?.getAttribute("aria-rowindex")).toBe("2");
        expect(seen.at(-1)).toBe(`0-${rows.length}`);
    });

    it("follows a scroll, rendering only the lines that enter the window", async () => {
        const { root, seen } = await setup();
        const before = new Set(bodyRows());
        const count = await countRenders(() => {
            root.scrollTop = 60;
            fireEvent.scroll(root);
        });
        const entered = bodyRows().filter((row) => !before.has(row));
        expect(entered.length).toBeGreaterThan(0);
        const cols =
            parts("row")[1]?.querySelectorAll('[data-pivot-table-part="cell"]')
                .length ?? 0;
        // the rows that stay render nothing; the spacers resize themselves
        expect(count.byName.PivotTableRow).toBe(entered.length);
        expect(count.byName.PivotTableCell).toBe(entered.length * cols);
        expect(count.byName.CellText).toBe(entered.length * cols);
        root.scrollTop = 4000;
        fireEvent.scroll(root);
        await flush();
        const rows = bodyRows();
        // line 200 is at 4000px: the window starts the overscan before it
        expect(rows[0]).toBe(1 + 198);
        expect(seen.at(-1)).toBe(`198-${198 + rows.length}`);
        const spacer = parts("spacer").find(
            (spacer) => spacer.dataset.axis === "rows",
        );
        expect(spacer?.style.blockSize).toBe(`${198 * 20}px`);
    });

    it("scrolls the window to the focus: Ctrl+End reaches the last cell", async () => {
        await setup();
        at(1, 1)?.focus();
        await flush();
        document.activeElement?.dispatchEvent(
            new KeyboardEvent("keydown", {
                key: "End",
                ctrlKey: true,
                bubbles: true,
                cancelable: true,
            }),
        );
        await flush();
        expect(document.activeElement?.getAttribute("data-row-index")).toBe(
            "501",
        );
        expect(document.activeElement?.getAttribute("data-col-index")).toBe(
            "41",
        );
        expect(bodyRows().at(-1)).toBe(501);
    });
});
