import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";

// Every feature together (fixtures/stress: dragAndDrop() and virtualization() over 20,000
// records): the window, a scroll, a field dragged while the table is windowed, and axe.

const ROOT = '[data-pivot-table-part="root"]';
const rows = (page: Page) =>
    page.locator('tbody [data-pivot-table-part="row"]');
const fieldsOf = (page: Page, area: string) =>
    page
        .locator(
            `[data-pivot-table-part="area"][data-area="${area}"] [data-pivot-table-part="field"]`,
        )
        .evaluateAll((items) =>
            items.map((item) => item.getAttribute("data-field")),
        );

test.beforeEach(async ({ page }) => {
    await page.goto("/fixtures/stress/");
    await expect(page.locator(ROOT)).toBeVisible();
});

test("axe finds no violation, windowed", async ({ page }) => {
    const results = await new AxeBuilder({ page }).include(ROOT).analyze();
    expect(results.violations.map((violation) => violation.id)).toEqual([]);
});

test("renders a window of the rows, with the counts of all", async ({
    page,
}) => {
    const grid = page.getByRole("treegrid");
    expect(Number(await grid.getAttribute("aria-rowcount"))).toBeGreaterThan(
        100,
    );
    expect(await rows(page).count()).toBeLessThan(40);
    await page.getByTestId("scroller").evaluate((element) => {
        element.scrollTop = element.scrollHeight;
    });
    await expect(page.getByRole("rowheader", { name: "Total" })).toBeVisible();
    expect(await rows(page).count()).toBeLessThan(40);
});

test("a field moves by keyboard while the table is windowed", async ({
    page,
}) => {
    expect(await fieldsOf(page, "rows")).toEqual(["shop", "team", "month"]);
    const month = page.locator(
        '[data-pivot-table-part="field"][data-field="month"]',
    );
    await month.focus();
    await page.keyboard.press(" ");
    await expect(page.locator(ROOT)).toHaveAttribute("data-dragging", "");
    // from the end of the rows, one place on is the columns' first
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("Enter");
    await expect.poll(() => fieldsOf(page, "rows")).toEqual(["shop", "team"]);
    expect(await fieldsOf(page, "cols")).toContain("month");
    await expect(month).toBeFocused();
    expect(await rows(page).count()).toBeLessThan(40);
});
