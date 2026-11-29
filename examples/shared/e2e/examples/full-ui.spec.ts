import { expect, type Locator, type Page, test } from "@playwright/test";
import {
    choose,
    drag,
    header,
    openExample,
    part,
    pointIn,
    rowHeaderTexts,
} from "../helpers";

// full-ui: the field list's areas with drag and drop, the filter menus, a value's aggregator, an
// axis' order, and the live region.

/** The fields of an area, in order. */
const fieldsOf = (stage: Locator | Page, area: string) =>
    part(stage, "area", { "data-area": area })
        .locator('[data-pivot-table-part="field"]')
        .evaluateAll((items) =>
            items.map((item) => item.getAttribute("data-field")),
        );

const field = (stage: Locator | Page, name: string) =>
    part(stage, "field", { "data-field": name });

test("drags a field onto the rows with the pointer", async ({ page }) => {
    const stage = await openExample(page, "full-ui");
    expect(await fieldsOf(stage, "rows")).toEqual(["region"]);
    await drag(
        page,
        await pointIn(field(stage, "category"), 0.2),
        await pointIn(part(stage, "area", { "data-area": "rows" }), 0.9, 0.5),
    );
    await expect
        .poll(() => fieldsOf(stage, "rows"))
        .toEqual(["region", "category"]);
    await expect(header(stage, "rows", "Furniture").first()).toBeVisible();
});

test("moves a field with the keyboard, and says so in the live region", async ({
    page,
}) => {
    const stage = await openExample(page, "full-ui");
    const status = stage.getByRole("status");
    await field(stage, "category").focus();
    await page.keyboard.press(" ");
    // the grab, then the place it starts from
    await expect(status).toHaveText(/^Category: Fields, position \d+\.$/);
    await page.keyboard.press("Escape");
    await expect(status).toHaveText("Category: move cancelled.");
    expect(await fieldsOf(stage, "rows")).toEqual(["region"]);
    // grab it again and walk to the rows: the places are announced on the way
    await page.keyboard.press(" ");
    for (let step = 0; step < 20; step++) {
        await page.keyboard.press("ArrowRight");
        if (/Rows, position 2/.test((await status.textContent()) ?? "")) break;
    }
    await expect(status).toHaveText("Category: Rows, position 2.");
    await page.keyboard.press("Enter");
    await expect(status).toHaveText("Category dropped in Rows, position 2.");
    await expect
        .poll(() => fieldsOf(stage, "rows"))
        .toEqual(["region", "category"]);
    // the focus stays on the field, in its new area
    await expect(field(stage, "category")).toBeFocused();
});

test("filters a field from its menu: a value left out, only one, then every one", async ({
    page,
}) => {
    const stage = await openExample(page, "full-ui");
    await stage.getByRole("button", { name: "Filter Region" }).click();
    const menu = page.getByRole("dialog");
    await menu.getByRole("checkbox", { name: /^East/ }).click();
    await expect(header(stage, "rows", "East")).toHaveCount(0);
    await expect(field(stage, "region")).toHaveAttribute("data-filtered", "");
    await menu.getByRole("button", { name: "Only North" }).click();
    expect(await rowHeaderTexts(stage)).toEqual(["North", "Total"]);
    await menu.getByLabel("Search Region").fill("st");
    await expect(menu.getByRole("checkbox")).toHaveCount(2);
    await menu.getByRole("button", { name: "Show every region" }).click();
    expect(await rowHeaderTexts(stage)).toEqual([
        "East",
        "North",
        "South",
        "West",
        "Total",
    ]);
});

test("changes a value's aggregator, and an axis' order", async ({ page }) => {
    const stage = await openExample(page, "full-ui");
    await choose(
        page,
        stage.getByRole("combobox", { name: "Aggregator" }),
        "Average",
    );
    await expect(header(stage, "cols", "2023")).toBeVisible();
    await expect(
        part(stage, "value").getByRole("combobox", { name: "Aggregator" }),
    ).toHaveText(/Average/);
    await stage.getByRole("button", { name: "Order rows A to Z" }).click();
    expect((await rowHeaderTexts(stage)).slice(0, 4)).toEqual([
        "West",
        "South",
        "North",
        "East",
    ]);
});
