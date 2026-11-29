import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";
import { openExample } from "../helpers";

// export: the table as CSV and TSV, downloaded or copied, its labels the app's.

test("shows the CSV and downloads the same text", async ({ page }) => {
    const stage = await openExample(page, "export");
    const csv = stage.getByTestId("csv");
    await expect(csv).toContainText(",2023,2024,2025,Total");
    const lines = ((await csv.textContent()) ?? "").trim().split(/\r?\n/);
    expect(lines.map((line) => line.split(",")[0])).toEqual([
        "",
        "East",
        "North",
        "South",
        "West",
        "Total",
    ]);
    // the numbers stay numbers, to the cent
    for (const value of lines[1]?.split(",").slice(1) ?? []) {
        expect(value).toMatch(/^\d+(\.\d{1,2})?$/);
    }
    const [file] = await Promise.all([
        page.waitForEvent("download"),
        stage.getByRole("button", { name: "Download CSV" }).click(),
    ]);
    expect(file.suggestedFilename()).toBe("revenue.csv");
    const text = await readFile((await file.path()) ?? "", "utf-8");
    expect(text.trim().split(/\r?\n/)).toEqual(lines);
});

test("downloads and copies the TSV", async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    const stage = await openExample(page, "export");
    const [file] = await Promise.all([
        page.waitForEvent("download"),
        stage.getByRole("button", { name: "Download TSV" }).click(),
    ]);
    expect(file.suggestedFilename()).toBe("revenue.tsv");
    const text = await readFile((await file.path()) ?? "", "utf-8");
    expect(text.split("\n")[0]).toBe("\t2023\t2024\t2025\tTotal");
    await stage.getByRole("button", { name: "Copy for a spreadsheet" }).click();
    await expect(stage.getByRole("status")).toHaveText(
        "Copied: paste it into a spreadsheet.",
    );
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
        text,
    );
});
