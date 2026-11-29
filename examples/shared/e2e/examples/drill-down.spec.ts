import { expect, type Page, test } from "@playwright/test";
import { header, openExample, openHosted, rowOf } from "../helpers";

// drill-down: a cell's records in a dialog, opened by a click or Enter on the cell; hosted, the
// dialog is promoted over the site's page (overlay promotion, contract §5.4).

const chairIn2024 = (scope: Parameters<typeof rowOf>[0]) =>
    rowOf(scope, "Chair").locator('[data-pivot-table-part="cell"]').nth(1);

test("a click on a cell lists its sales, and Escape gives the focus back", async ({
    page,
}) => {
    const stage = await openExample(page, "drill-down");
    const cell = chairIn2024(stage);
    await expect(cell).toHaveAttribute("aria-haspopup", "dialog");
    await cell.click();
    const dialog = page.getByRole("dialog", {
        name: "Furniture, Chair · 2024",
    });
    await expect(dialog).toBeVisible();
    await expect(dialog).toContainText(/\d+ sales, \$[\d,]+ in all\./);
    const records = dialog.locator("tbody tr");
    expect(await records.count()).toBeGreaterThan(0);
    // every record is a 2024 chair
    for (const text of await records
        .locator("td:first-child")
        .allTextContents()) {
        expect(text).toMatch(/2024$/);
    }
    for (const text of await records
        .locator("td:nth-child(3)")
        .allTextContents()) {
        expect(text).toBe("Chair");
    }
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(cell).toBeFocused();
});

test("Enter on a total cell lists every sale of its row", async ({ page }) => {
    const stage = await openExample(page, "drill-down");
    const total = rowOf(stage, "Total")
        .locator('[data-pivot-table-part="cell"]')
        .last();
    await total.focus();
    await page.keyboard.press("Enter");
    const dialog = page.getByRole("dialog", {
        name: "Every category · every year",
    });
    await expect(dialog).toContainText("1,200 sales");
    await expect(dialog).toContainText("The first 100 of 1,200.");
    await dialog.getByRole("button", { name: "Close" }).last().click();
    await expect(dialog).toBeHidden();
    await expect(header(stage, "rows", "Furniture")).toBeVisible();
});

const overlayMessages = (page: Page) =>
    page.evaluate(() =>
        (
            window as unknown as {
                messages: { type: string; open?: boolean }[];
            }
        ).messages
            .filter(
                (m) =>
                    m.type === "fragiola:example:overlay" ||
                    m.type === "fragiola:example:armed",
            )
            .map((m) =>
                m.type === "fragiola:example:armed"
                    ? "armed"
                    : `open:${m.open}`,
            ),
    );

test("hosted, the records dialog is promoted over the page and put back after", async ({
    page,
}) => {
    const frame = await openHosted(page, { id: "drill-down", promote: "1" });
    await chairIn2024(frame).click();
    const dialog = frame.getByRole("dialog", {
        name: "Furniture, Chair · 2024",
    });
    await expect(dialog).toBeVisible();
    await expect(page.getByTestId("frame")).toHaveAttribute(
        "data-promoted",
        "",
    );
    await expect
        .poll(() => overlayMessages(page))
        .toEqual(["open:true", "armed"]);
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect
        .poll(() => overlayMessages(page))
        .toEqual(["open:true", "armed", "open:false"]);
    await expect(page.getByTestId("frame")).not.toHaveAttribute(
        "data-promoted",
        "",
    );
});
