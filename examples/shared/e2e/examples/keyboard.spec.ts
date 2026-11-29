import { expect, test } from "@playwright/test";
import { focused, header, openExample, rowOf, stop } from "../helpers";

// keyboard: one tab stop, a roving focus, Enter on a group on either axis, the tree's arrows, and
// the live region's words.

test("is one tab stop: Tab enters the table on its first column header", async ({
    page,
}) => {
    const stage = await openExample(page, "keyboard");
    const table = stage.getByRole("treegrid");
    await expect(table.locator('[tabindex="0"]')).toHaveCount(1);
    await stop(stage, 0, 1).focus();
    expect(await focused(page)).toMatchObject({
        rowIndex: "0",
        colIndex: "1",
        text: "2023",
    });
    // the corner is no stop: Left stays
    await page.keyboard.press("ArrowLeft");
    expect((await focused(page)).colIndex).toBe("1");
});

test("Enter expands a column group, and the live region says so", async ({
    page,
}) => {
    const stage = await openExample(page, "keyboard");
    await header(stage, "cols", "2023").focus();
    await page.keyboard.press("Enter");
    await expect(stage.getByTestId("announcement")).toHaveText(
        "2023 expanded.",
    );
    await expect(header(stage, "cols", "Q1")).toHaveCount(2);
    // a spanned header is one stop: Down goes to its first quarter
    await page.keyboard.press("ArrowDown");
    expect((await focused(page)).text).toBe("Q1");
});

test("the arrows walk the row tree: Left collapses and goes up, Right expands and goes in", async ({
    page,
}) => {
    const stage = await openExample(page, "keyboard");
    await header(stage, "rows", "Japan").focus();
    await page.keyboard.press("ArrowLeft");
    expect((await focused(page)).text).toBe("East");
    await page.keyboard.press("ArrowLeft");
    await expect(rowOf(stage, "East")).toHaveAttribute(
        "aria-expanded",
        "false",
    );
    await expect(stage.getByTestId("announcement")).toHaveText(
        "East collapsed.",
    );
    await page.keyboard.press("ArrowRight");
    await expect(rowOf(stage, "East")).toHaveAttribute("aria-expanded", "true");
    await page.keyboard.press("ArrowRight");
    expect((await focused(page)).text).toBe("Japan");
    // into the leaf's cells, then Home and End along its row
    await page.keyboard.press("ArrowRight");
    expect((await focused(page)).part).toBe("cell");
    await page.keyboard.press("End");
    const end = await focused(page);
    await page.keyboard.press("Home");
    expect((await focused(page)).text).toBe("Japan");
    expect(Number(end.colIndex)).toBeGreaterThan(1);
    // Ctrl+Home goes to the table's first stop
    await page.keyboard.press("Control+Home");
    expect((await focused(page)).text).toBe("2023");
});
