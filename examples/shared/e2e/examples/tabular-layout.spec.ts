import { expect, test } from "@playwright/test";
import { header, openExample } from "../helpers";

// tabular-layout: a header column per row field with row spans (a grid), or the compact tree.

test("is a grid, each group's header spanning its rows", async ({ page }) => {
    const stage = await openExample(page, "tabular-layout");
    const grid = stage.getByRole("grid");
    await expect(grid).toHaveAccessibleName(
        "Revenue by region, country, channel and year",
    );
    const north = header(stage, "rows", "North");
    expect(Number(await north.getAttribute("rowspan"))).toBeGreaterThan(3);
    await expect(header(stage, "rows", "Finland total")).toBeVisible();
    // the missing channel is the app's words
    await expect(header(stage, "rows", "Not set").first()).toBeVisible();
    // a collapsed group's toggle expands it
    await stage.getByRole("button", { name: "Expand East" }).click();
    await expect(header(stage, "rows", "Japan")).toBeVisible();
});

test("switches to the compact tree and back", async ({ page }) => {
    const stage = await openExample(page, "tabular-layout");
    await stage.getByRole("radio", { name: "Compact" }).click();
    await expect(stage.getByRole("treegrid")).toBeVisible();
    await expect(header(stage, "rows", "North")).not.toHaveAttribute(
        "rowspan",
        /.+/,
    );
    await stage.getByRole("radio", { name: "Tabular" }).click();
    await expect(stage.getByRole("grid")).toBeVisible();
});
