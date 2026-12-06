import { expect, type Locator, test } from "@playwright/test";
import { header, openExample, part } from "../helpers";

// large-data: 100,000 records, about 1,200 rows: only the rows in view are rendered.

test("renders a window of the rows, and its counts say how many there are", async ({
    page,
}) => {
    const stage = await openExample(page, "large-data");
    const table = stage.getByRole("treegrid");
    const count = Number(await table.getAttribute("aria-rowcount"));
    expect(count).toBeGreaterThan(1000);
    const rendered = await part(stage, "row").count();
    expect(rendered).toBeGreaterThan(5);
    expect(rendered).toBeLessThan(100);
    await expect(header(stage, "rows", "Total")).toHaveCount(0);
});

test("scrolls to the end and renders the last rows, the head still in view", async ({
    page,
}) => {
    const stage = await openExample(page, "large-data");
    const root = part(stage, "root");
    await root.evaluate((element) => {
        element.scrollTop = element.scrollHeight;
    });
    await expect(header(stage, "rows", "Total")).toBeVisible();
    await expect(header(stage, "cols", "2023")).toBeInViewport();
    expect(await part(stage, "row").count()).toBeLessThan(100);
});

test("the keyboard moves a page down within the window, and the window follows", async ({
    page,
}) => {
    const stage = await openExample(page, "large-data");
    await header(stage, "rows", "East").focus();
    for (let i = 0; i < 6; i++) await page.keyboard.press("PageDown");
    const index = await page.evaluate(() =>
        Number(
            (document.activeElement as HTMLElement | null)?.dataset.rowIndex,
        ),
    );
    expect(index).toBeGreaterThan(30);
    await expect(page.locator(":focus")).toBeInViewport();
});

/** The last column's index, from the table's count. */
const lastCol = async (stage: Locator) =>
    Number(await stage.getByRole("treegrid").getAttribute("aria-colcount")) - 1;

/** Scrolls the table to its inline end, again while the window still grows the scroll width. */
async function scrollToInlineEnd(stage: Locator) {
    const root = part(stage, "root");
    await expect(async () => {
        const atEnd = await root.evaluate((element) => {
            const rtl = getComputedStyle(element).direction === "rtl";
            const end = element.scrollWidth - element.clientWidth;
            const before = Math.abs(element.scrollLeft);
            element.scrollLeft = rtl ? -end : end;
            return end > 0 && Math.abs(before - end) < 2;
        });
        expect(atEnd).toBe(true);
    }).toPass();
}

test("End moves the focus to the last column and scrolls it into view", async ({
    page,
}) => {
    // narrow: the columns do not fit, the window leaves some out on each side
    await page.setViewportSize({ width: 520, height: 500 });
    const stage = await openExample(page, "large-data");
    await part(stage, "cell").first().click();
    await page.keyboard.press("End");
    const focused = page.locator(":focus");
    await expect(focused).toHaveAttribute(
        "data-col-index",
        String(await lastCol(stage)),
    );
    await expect(focused).toBeInViewport({ ratio: 0.9 });
});

test("right to left, the columns follow the scroll and End reaches the last one", async ({
    page,
}) => {
    await page.setViewportSize({ width: 520, height: 500 });
    const stage = await openExample(page, "large-data");
    // the example has no direction of its own: it takes the page's
    await page.evaluate(() => {
        document.documentElement.dir = "rtl";
    });
    const root = part(stage, "root");
    await expect(root).toHaveCSS("direction", "rtl");
    const last = await lastCol(stage);
    await scrollToInlineEnd(stage);
    await expect(
        part(stage, "cell")
            .and(stage.locator(`[data-col-index="${last}"]`))
            .first(),
    ).toBeInViewport({ ratio: 0.9 });

    await root.evaluate((element) => {
        element.scrollLeft = 0;
    });
    const first = part(stage, "cell")
        .and(stage.locator('[data-col-index="1"]'))
        .first();
    await first.click();
    await page.keyboard.press("End");
    const focused = page.locator(":focus");
    await expect(focused).toHaveAttribute("data-col-index", String(last));
    await expect(focused).toBeInViewport({ ratio: 0.9 });
});
