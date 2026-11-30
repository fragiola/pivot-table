import { expect, test } from "@playwright/test";
import { openExample, part } from "../helpers";

// heatmap: each leaf cell paints its place on a scale of the table, its row or its column. The
// example marks each cell's heat (`data-heat`, 0 to 1) on the layer it paints.

const heats = (stage: Parameters<typeof part>[0]) =>
    part(stage, "cell").locator("[data-heat]");

test("scales the leaf cells over the whole table, the totals plain", async ({
    page,
}) => {
    const stage = await openExample(page, "heatmap");
    // 9 products by 12 months; the totals have no heat
    await expect(heats(stage)).toHaveCount(108);
    await expect(
        heats(stage).and(stage.locator('[data-heat="1.00"]')),
    ).toHaveCount(1);
    await expect(
        part(stage, "cell", { "data-total": "" }).locator("[data-heat]"),
    ).toHaveCount(0);
});

test("scales each row, then each column, on its own", async ({ page }) => {
    const stage = await openExample(page, "heatmap");
    const hottest = () => stage.locator('[data-heat="1.00"]').count();
    await stage.getByRole("radio", { name: "Each row" }).click();
    // every product's row has its own hottest month (polled: a framework may render the new scope
    // after the click returns, as Angular's zoneless scheduler does)
    await expect.poll(hottest).toBeGreaterThanOrEqual(9);
    await stage.getByRole("radio", { name: "Each column" }).click();
    await expect.poll(hottest).toBeGreaterThanOrEqual(12);
});
