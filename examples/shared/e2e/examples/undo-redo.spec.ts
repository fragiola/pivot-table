import { expect, test } from "@playwright/test";
import { header, openExample, rowOf } from "../helpers";

// undo-redo: each change of the configuration is a step, undone and redone; the controls follow.

test("undoes and redoes a collapse and the subtotals, the controls following", async ({
    page,
}) => {
    const stage = await openExample(page, "undo-redo");
    const steps = stage.getByTestId("undo-steps");
    const undo = stage.getByRole("button", { name: "Undo" });
    const redo = stage.getByRole("button", { name: "Redo" });
    const subtotals = stage.getByRole("switch", { name: "Subtotals" });
    await expect(steps).toHaveText("Nothing to undo.");
    await expect(undo).toBeDisabled();
    await subtotals.click();
    await expect(subtotals).not.toBeChecked();
    await stage.getByRole("button", { name: "Collapse Furniture" }).click();
    await expect(steps).toHaveText("2 steps to undo.");
    await undo.click();
    await expect(rowOf(stage, "Furniture")).toHaveAttribute(
        "aria-expanded",
        "true",
    );
    await undo.click();
    await expect(subtotals).toBeChecked();
    await expect(steps).toHaveText("Nothing to undo.");
    await redo.click();
    await expect(subtotals).not.toBeChecked();
    await expect(redo).toBeEnabled();
});

test("Ctrl+Z and Ctrl+Shift+Z in the table, a layout step included", async ({
    page,
}) => {
    const stage = await openExample(page, "undo-redo");
    await stage.getByRole("radio", { name: "Tabular" }).click();
    await expect(stage.getByRole("grid")).toBeVisible();
    await header(stage, "cols", "2023").focus();
    await page.keyboard.press("Control+z");
    await expect(stage.getByRole("treegrid")).toBeVisible();
    await expect(stage.getByRole("radio", { name: "Compact" })).toBeChecked();
    await page.keyboard.press("Control+Shift+z");
    await expect(stage.getByRole("grid")).toBeVisible();
});
