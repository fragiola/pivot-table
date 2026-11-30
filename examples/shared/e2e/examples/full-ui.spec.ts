import { expect, type Locator, type Page, test } from "@playwright/test";
import {
    axeViolations,
    choose,
    drag,
    header,
    openExample,
    part,
    pointIn,
    rowHeaderTexts,
} from "../helpers";

// full-ui: one builder where the field list's areas frame the table, with drag and drop (a chip
// following the pointer, a line where it will drop, a hint in an empty zone), the filter menus, a
// value's menu (its aggregator), an axis' order, and the live region.

/** The fields of an area, in order. */
const fieldsOf = (stage: Locator | Page, area: string) =>
    part(stage, "area", { "data-area": area })
        .locator('[data-pivot-table-part="field"]')
        .evaluateAll((items) =>
            items.map((item) => item.getAttribute("data-field")),
        );

const field = (stage: Locator | Page, name: string) =>
    part(stage, "field", { "data-field": name });

const area = (stage: Locator | Page, name: string) =>
    part(stage, "area", { "data-area": name });

/** Presses a field and moves the pointer to a point, past the drag threshold, without dropping. */
async function hold(
    page: Page,
    from: { x: number; y: number },
    to: { x: number; y: number },
) {
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    await page.mouse.move(from.x + 6, from.y + 6, { steps: 4 });
    await page.mouse.move(to.x, to.y, { steps: 10 });
}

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

test("changes a value's aggregator from its chip's menu, and an axis' order", async ({
    page,
}) => {
    const stage = await openExample(page, "full-ui");
    await part(stage, "value")
        .getByRole("button", { name: "Sum of Revenue" })
        .click();
    await choose(
        page,
        page.getByRole("dialog").getByRole("combobox", { name: "Aggregator" }),
        "Average",
    );
    await expect(header(stage, "cols", "2023")).toBeVisible();
    await expect(part(stage, "value")).toHaveText(/Average of Revenue/);
    // the select's list closed, Escape closes the menu
    await expect(page.getByRole("listbox")).toHaveCount(0);
    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await stage.getByRole("button", { name: "Order rows A to Z" }).click();
    expect((await rowHeaderTexts(stage)).slice(0, 4)).toEqual([
        "West",
        "South",
        "North",
        "East",
    ]);
});

test("a pointer drag shows the field's chip under the pointer, and drops where the line is", async ({
    page,
}) => {
    const stage = await openExample(page, "full-ui");
    const preview = part(stage, "drag-preview");
    await expect(preview).toHaveCount(0);
    // over the start of Year, in the columns: the place before it
    const to = await pointIn(field(stage, "year"), 0.15);
    await hold(page, await pointIn(field(stage, "category"), 0.2), to);
    await expect(preview).toBeVisible();
    await expect(preview).toHaveAttribute("data-field", "category");
    await expect(preview).toHaveAttribute("aria-hidden", "true");
    await expect(preview).toContainText("Category");
    // the chip follows the pointer, and the field it lifts is a placeholder
    const box = await preview.boundingBox();
    expect(
        box &&
            to.x >= box.x - 1 &&
            to.x <= box.x + box.width + 1 &&
            to.y >= box.y - 1 &&
            to.y <= box.y + box.height + 1,
    ).toBe(true);
    await expect(field(stage, "category")).toHaveAttribute("data-dragging", "");
    await expect(part(stage, "root")).toHaveAttribute("data-dragging", "");
    await expect(area(stage, "cols")).toHaveAttribute("data-drop-target", "");
    // the line stands in the gap before Year
    const line = part(stage, "drop-indicator", { "data-area": "cols" });
    await expect(line).toHaveAttribute("data-index", "0");
    await expect(line).toHaveAttribute("data-orientation", "vertical");
    const lineBox = await line.boundingBox();
    const yearBox = await field(stage, "year").boundingBox();
    expect(lineBox && yearBox && Math.abs(lineBox.x - yearBox.x) < 12).toBe(
        true,
    );
    await page.mouse.up();
    await expect(preview).toHaveCount(0);
    await expect
        .poll(() => fieldsOf(stage, "cols"))
        .toEqual(["category", "year"]);
});

test("an empty zone says what to drop there", async ({ page }) => {
    const stage = await openExample(page, "full-ui");
    await expect(area(stage, "rows")).not.toContainText("Drag fields here");
    await drag(
        page,
        await pointIn(field(stage, "region"), 0.1),
        await pointIn(area(stage, "unused"), 0.5, 0.9),
    );
    await expect.poll(() => fieldsOf(stage, "rows")).toEqual([]);
    await expect(area(stage, "rows")).toContainText("Drag fields here");
    await part(stage, "value")
        .getByRole("button", { name: "Sum of Revenue" })
        .click();
    await page.getByRole("button", { name: "Remove value" }).click();
    await expect(area(stage, "values")).toContainText(
        "Drop a field to add a value",
    );
});

test("in a right-to-left page, the keyboard drag goes on with ArrowLeft", async ({
    page,
}) => {
    const stage = await openExample(page, "full-ui");
    await page.evaluate(() => {
        document.documentElement.dir = "rtl";
    });
    const status = stage.getByRole("status");
    await field(stage, "category").focus();
    await page.keyboard.press(" ");
    await expect(status).toHaveText(/^Category: Fields, position \d+\.$/);
    for (let step = 0; step < 20; step++) {
        await page.keyboard.press("ArrowLeft");
        if (/Rows, position 2/.test((await status.textContent()) ?? "")) break;
    }
    await expect(status).toHaveText("Category: Rows, position 2.");
    // ArrowRight goes back
    await page.keyboard.press("ArrowRight");
    await expect(status).toHaveText("Category: Rows, position 1.");
    await page.keyboard.press("ArrowLeft");
    await page.keyboard.press("Enter");
    await expect(status).toHaveText("Category dropped in Rows, position 2.");
    expect(await fieldsOf(stage, "rows")).toEqual(["region", "category"]);
});

test("has no axe violation, idle and in the middle of a drag", async ({
    page,
}) => {
    const stage = await openExample(page, "full-ui");
    expect(await axeViolations(page)).toEqual([]);
    await hold(
        page,
        await pointIn(field(stage, "category"), 0.2),
        await pointIn(area(stage, "rows"), 0.5, 0.8),
    );
    await expect(part(stage, "drag-preview")).toBeVisible();
    await expect(area(stage, "rows")).toHaveAttribute("data-drop-target", "");
    expect(await axeViolations(page)).toEqual([]);
    await page.mouse.up();
});
