import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";

// The library's own behaviour in a real browser, on the bare fixture (fixtures/bare: no feature,
// native elements): the treegrid's roles and levels, one tab stop, the keyboard across spans, the
// toggles, the announcements, and axe.

const ROOT = '[data-pivot-table-part="root"]';
const at = (page: Page, rowIndex: number, colIndex: number) =>
    page.locator(
        `[data-row-index="${rowIndex}"][data-col-index="${colIndex}"]:not([data-pivot-table-part="row"])`,
    );
const focusedAt = (page: Page) =>
    page.evaluate(() => {
        const element = document.activeElement as HTMLElement | null;
        return [element?.dataset.rowIndex, element?.dataset.colIndex].map(
            Number,
        );
    });

test.beforeEach(async ({ page }) => {
    await page.goto("/fixtures/bare/");
    await expect(page.locator(ROOT)).toBeVisible();
});

test("axe finds no violation", async ({ page }) => {
    const results = await new AxeBuilder({ page }).include(ROOT).analyze();
    expect(results.violations.map((violation) => violation.id)).toEqual([]);
});

test("is a treegrid with levels, one tab stop, and nested column headers", async ({
    page,
}) => {
    const grid = page.getByRole("treegrid", { name: "Orders" });
    await expect(grid).toBeVisible();
    await expect(grid.locator('[tabindex="0"]')).toHaveCount(1);
    await expect(
        page.locator('[role="row"][aria-level="1"]').first(),
    ).toHaveAttribute("aria-expanded", "true");
    await expect(
        page.locator('[role="row"][aria-level="2"]').first(),
    ).not.toHaveAttribute("aria-expanded", /.*/);
    expect(
        Number(
            await page
                .getByRole("columnheader", { name: /2024/ })
                .first()
                .getAttribute("colspan"),
        ),
    ).toBeGreaterThan(1);
});

test("the arrows cross the spans, keeping the column the focus came from", async ({
    page,
}) => {
    // the first column header: 2024, spanning its kinds and its subtotal
    await page.keyboard.press("Tab");
    expect(await focusedAt(page)).toEqual([0, 1]);
    await page.keyboard.press("ArrowDown");
    expect(await focusedAt(page)).toEqual([1, 1]);
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("ArrowUp");
    // back on 2024, the span the column belongs to
    expect(await focusedAt(page)).toEqual([0, 1]);
    await page.keyboard.press("ArrowDown");
    expect(await focusedAt(page)).toEqual([1, 2]);
});

test("Enter on a column group collapses it and announces it; the toggle does too", async ({
    page,
}) => {
    await at(page, 0, 1).focus();
    await page.keyboard.press("Enter");
    await expect(at(page, 0, 1)).toHaveAttribute("data-collapsed", "");
    await expect(page.getByTestId("heard")).toHaveText(
        "group.toggle [2024] true",
    );
    await expect(at(page, 0, 1)).toBeFocused();
    await page.getByRole("button", { name: "Toggle 2024" }).click();
    await expect(at(page, 0, 1)).not.toHaveAttribute("data-collapsed", "");
});

test("Left collapses a row group and Right expands it again", async ({
    page,
}) => {
    const firstGroup = page.locator('[role="row"][aria-level="1"]').first();
    const header = firstGroup.locator('[data-pivot-table-part="header-cell"]');
    await header.focus();
    await page.keyboard.press("ArrowLeft");
    await expect(firstGroup).toHaveAttribute("aria-expanded", "false");
    await page.keyboard.press("ArrowRight");
    await expect(firstGroup).toHaveAttribute("aria-expanded", "true");
});
