import { expect, test } from "@playwright/test";
import { cellTexts, header, openExample, rowOf } from "../helpers";

// subtotals-and-collapse: the totals switched on and off, the groups collapsed and expanded.

test("switches the subtotals and both grand totals", async ({ page }) => {
    const stage = await openExample(page, "subtotals-and-collapse");
    await expect(header(stage, "cols", "2025 total")).toBeVisible();
    await stage.getByRole("switch", { name: "Subtotals" }).click();
    await expect(header(stage, "cols", "2025 total")).toHaveCount(0);
    // a compact group's row shows no values without its subtotal
    expect(
        (await cellTexts(rowOf(stage, "Furniture"))).every(
            (text) => text === "",
        ),
    ).toBe(true);
    await stage.getByRole("switch", { name: "Total row" }).click();
    await expect(header(stage, "rows", "Total")).toHaveCount(0);
    await stage.getByRole("switch", { name: "Total column" }).click();
    await expect(header(stage, "cols", "Total")).toHaveCount(0);
    await stage.getByRole("switch", { name: "Subtotals" }).click();
    await expect(header(stage, "cols", "2025 total")).toBeVisible();
});

test("collapses and expands every group at once", async ({ page }) => {
    const stage = await openExample(page, "subtotals-and-collapse");
    await expect(header(stage, "cols", "Q1")).toBeVisible();
    await stage.getByRole("button", { name: "Collapse all" }).click();
    await expect(header(stage, "rows", "Chair")).toHaveCount(0);
    await expect(header(stage, "cols", "Q1")).toHaveCount(0);
    await expect(rowOf(stage, "Tech")).toHaveAttribute(
        "aria-expanded",
        "false",
    );
    await stage.getByRole("button", { name: "Expand all" }).click();
    await expect(header(stage, "rows", "Chair")).toBeVisible();
    await expect(header(stage, "cols", "Q1")).toHaveCount(3);
});

test("collapses a column group from its toggle", async ({ page }) => {
    const stage = await openExample(page, "subtotals-and-collapse");
    await stage.getByRole("button", { name: "Collapse 2025" }).click();
    await expect(header(stage, "cols", "Q1")).toHaveCount(0);
    await expect(header(stage, "cols", "2025")).toHaveAttribute(
        "data-collapsed",
        "",
    );
});
