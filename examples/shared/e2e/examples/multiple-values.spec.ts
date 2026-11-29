import { expect, test } from "@playwright/test";
import { cellTexts, header, openExample, rowOf } from "../helpers";

// multiple-values: three values side by side, each in its own style, across or down.

const VALUES = ["Sum of Revenue", "Sum of Units", "Average of Revenue"];

test("shows each value as a header level across, read in its own style", async ({
    page,
}) => {
    const stage = await openExample(page, "multiple-values");
    for (const name of VALUES) {
        await expect(header(stage, "cols", name).first()).toBeVisible();
    }
    // per year: revenue in dollars, units as a count, the average in dollars
    const [revenue, units, average] = await cellTexts(
        rowOf(stage, "Furniture"),
    );
    expect(revenue).toMatch(/^\$[\d,]+$/);
    expect(units).toMatch(/^[\d,]+$/);
    expect(average).toMatch(/^\$[\d,]+$/);
});

test("puts the values down, as a level of the rows", async ({ page }) => {
    const stage = await openExample(page, "multiple-values");
    await stage.getByRole("radio", { name: "Down" }).click();
    for (const name of VALUES) {
        await expect(header(stage, "rows", name).first()).toBeVisible();
        await expect(header(stage, "cols", name)).toHaveCount(0);
    }
    await stage.getByRole("radio", { name: "Across" }).click();
    await expect(header(stage, "cols", VALUES[0] ?? "").first()).toBeVisible();
});
