import { expect, test } from "@playwright/test";
import {
    cellTexts,
    header,
    openExample,
    rowHeaderTexts,
    rowOf,
} from "../helpers";

// sorting-and-orders: the months in a fiscal year's explicit order, or by their revenue; the
// years newest first.

const MONTHS = [
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
    "Jan",
    "Feb",
    "Mar",
];

const totals = async (stage: Parameters<typeof rowOf>[0], months: string[]) =>
    Promise.all(
        months.map(async (month) =>
            Number(
                ((await cellTexts(rowOf(stage, month))).at(-1) ?? "").replace(
                    /\D/g,
                    "",
                ),
            ),
        ),
    );

test("orders the months by the fiscal year, the years newest first", async ({
    page,
}) => {
    const stage = await openExample(page, "sorting-and-orders");
    expect((await rowHeaderTexts(stage)).slice(0, 12)).toEqual(MONTHS);
    const years = await stage
        .locator('[data-pivot-table-part="header-cell"][data-axis="cols"]')
        .allTextContents();
    expect(years.map((text) => text.trim())).toEqual([
        "2025",
        "2024",
        "2023",
        "Total",
    ]);
    // pressed again, the fiscal order turns
    await stage.getByRole("button", { name: /^Fiscal year/ }).click();
    expect((await rowHeaderTexts(stage)).slice(0, 12)).toEqual(
        [...MONTHS].reverse(),
    );
});

test("orders the months by their revenue, ascending then descending", async ({
    page,
}) => {
    const stage = await openExample(page, "sorting-and-orders");
    const revenue = stage.getByRole("button", { name: /^Revenue/ });
    await revenue.click();
    await expect(revenue).toHaveAttribute("aria-pressed", "true");
    await expect(revenue).toHaveAccessibleName("Revenue, ascending");
    const up = (await rowHeaderTexts(stage)).slice(0, 12);
    const upTotals = await totals(stage, up);
    expect(upTotals).toEqual([...upTotals].sort((a, b) => a - b));
    await revenue.click();
    await expect(revenue).toHaveAccessibleName("Revenue, descending");
    expect((await rowHeaderTexts(stage)).slice(0, 12)).toEqual(
        [...up].reverse(),
    );
    await expect(header(stage, "rows", "Total")).toBeVisible();
});
