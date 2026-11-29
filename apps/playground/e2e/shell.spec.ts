// From Query Builder (fragiola/query-builder, apps/playground/e2e/shell.spec.ts), same author and licence.
import { expect, test } from "@playwright/test";
import { EXAMPLES, SCENARIOS } from "./catalog";

// The shell renders every example of examples/react and every scenario in place, with no error.

for (const { id, kind } of [...EXAMPLES, ...SCENARIOS]) {
    test(`renders the ${kind} ${id}`, async ({ page }) => {
        const errors: string[] = [];
        page.on("pageerror", (error) => errors.push(String(error)));
        page.on("console", (message) => {
            if (message.type() === "error") errors.push(message.text());
        });
        await page.goto(`/?${kind}=${id}&theme=dark`);
        await expect(
            page
                .getByTestId("stage")
                .locator('[data-pivot-table-part="root"]')
                .first(),
        ).toBeVisible();
        await expect(page.locator("body")).toHaveAttribute(
            "data-example-theme",
            "dark",
        );
        expect(errors).toEqual([]);
    });
}

test("switches the theme and the entry from the sidebar", async ({ page }) => {
    await page.goto("/?example=basic");
    await page
        .getByRole("navigation", { name: "Playground" })
        .getByRole("combobox")
        .selectOption("terminal");
    await expect(page.locator("body")).toHaveAttribute(
        "data-example-theme",
        "terminal",
    );
    await page.getByRole("link", { name: "Heatmap" }).click();
    await expect(page).toHaveURL(/example=heatmap&theme=terminal/);
});
