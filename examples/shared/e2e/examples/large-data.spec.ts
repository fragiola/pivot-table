import { expect, test } from "@playwright/test";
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
