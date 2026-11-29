import { expect, test } from "@playwright/test";
import { choose, header, openExample, reset, rowOf } from "../helpers";

// controlled-and-persistence: the app holds the configuration, saves every change and restores it
// after a reload (the site's Reset), until its own Reset forgets it.

test("restores a collapsed group and the chosen rows after a reload", async ({
    page,
}) => {
    const stage = await openExample(page, "controlled-and-persistence");
    await stage.getByRole("button", { name: "Collapse East" }).click();
    await expect(rowOf(stage, "East")).toHaveAttribute(
        "aria-expanded",
        "false",
    );
    await reset(page);
    await expect(rowOf(stage, "East")).toHaveAttribute(
        "aria-expanded",
        "false",
    );
    await choose(
        page,
        stage.getByRole("combobox", { name: "Rows by" }),
        "Category",
    );
    await expect(header(stage, "rows", "Furniture")).toBeVisible();
    await reset(page);
    await expect(header(stage, "rows", "Furniture")).toBeVisible();
    await expect(header(stage, "rows", "East")).toHaveCount(0);
});

test("Reset forgets the saved configuration", async ({ page }) => {
    const stage = await openExample(page, "controlled-and-persistence");
    await choose(
        page,
        stage.getByRole("combobox", { name: "Rows by" }),
        "Channel",
    );
    await expect(header(stage, "rows", "Online")).toBeVisible();
    await stage.getByRole("button", { name: "Reset" }).click();
    await expect(header(stage, "rows", "East")).toBeVisible();
    await reset(page);
    await expect(header(stage, "rows", "East")).toBeVisible();
    await expect(rowOf(stage, "East")).toHaveAttribute("aria-expanded", "true");
});
