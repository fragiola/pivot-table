import { expect, test } from "@playwright/test";
import {
    cellTexts,
    focused,
    header,
    openExample,
    rowHeaderTexts,
    rowOf,
} from "../helpers";

// basic: regions and their countries down, years across, revenue summed, as a compact treegrid.

test("groups regions and countries, with subtotals and totals, formatted by the app", async ({
    page,
}) => {
    const stage = await openExample(page, "basic");
    await expect(stage.getByRole("treegrid")).toHaveAccessibleName(
        "Revenue by region and year",
    );
    const rows = await rowHeaderTexts(stage);
    expect(rows.slice(0, 4)).toEqual(["East", "Japan", "Korea", "Vietnam"]);
    expect(rows.at(-1)).toBe("Total");
    await expect(header(stage, "cols", "Total")).toBeVisible();
    // money, in whole dollars, for every cell of a region's row
    const east = await cellTexts(rowOf(stage, "East"));
    expect(east).toHaveLength(4);
    for (const text of east) expect(text).toMatch(/^\$[\d,]+$/);
    await expect(rowOf(stage, "East")).toHaveAttribute("aria-level", "1");
    await expect(rowOf(stage, "Japan")).toHaveAttribute("aria-level", "2");
});

test("a region collapses from its toggle, and expands with Enter on its header", async ({
    page,
}) => {
    const stage = await openExample(page, "basic");
    const east = rowOf(stage, "East");
    await expect(east).toHaveAttribute("aria-expanded", "true");
    await stage.getByRole("button", { name: "Collapse East" }).click();
    await expect(east).toHaveAttribute("aria-expanded", "false");
    await expect(header(stage, "rows", "Japan")).toHaveCount(0);
    // the toggle is no tab stop: the header is, and Enter toggles it
    await expect(
        stage.getByRole("button", { name: "Expand East" }),
    ).toHaveAttribute("tabindex", "-1");
    await header(stage, "rows", "East").focus();
    await page.keyboard.press("Enter");
    await expect(east).toHaveAttribute("aria-expanded", "true");
    await expect(header(stage, "rows", "Japan")).toBeVisible();
    expect((await focused(page)).text).toBe("East");
});
