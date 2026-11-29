import { expect, test } from "@playwright/test";
import { openExample, rowHeaderTexts, rowOf } from "../helpers";

// derived-fields: the order's year and quarter read from its date, its size binned from its units.

test("groups by fields computed from the records", async ({ page }) => {
    const stage = await openExample(page, "derived-fields");
    const sizes = await stage
        .locator('[data-pivot-table-part="header-cell"][data-axis="cols"]')
        .allTextContents();
    expect(sizes.map((text) => text.trim())).toEqual([
        "1–10 units",
        "11–20 units",
        "21–30 units",
        "31–40 units",
        "41–50 units",
        "Total",
    ]);
    expect(await rowHeaderTexts(stage)).toEqual([
        "2023",
        "2024",
        "2025",
        "Q1",
        "Q2",
        "Q3",
        "Q4",
        "Total",
    ]);
    // the counts add up to every record
    await expect(rowOf(stage, "Total")).toContainText("1,200");
});

test("a derived group collapses and expands like any other", async ({
    page,
}) => {
    const stage = await openExample(page, "derived-fields");
    await stage.getByRole("button", { name: "Expand 2023" }).click();
    expect((await rowHeaderTexts(stage)).slice(0, 6)).toEqual([
        "2023",
        "Q1",
        "Q2",
        "Q3",
        "Q4",
        "2024",
    ]);
});
