import { expect, test } from "@playwright/test";
import { focused, header, openExample, part, rowOf } from "../helpers";

// rtl: the same table right to left: the columns from the right, the arrows the way they point.

test("lays the columns out from the right", async ({ page }) => {
    const stage = await openExample(page, "rtl");
    await expect(part(stage, "root")).toHaveAttribute("dir", "rtl");
    const first = await header(stage, "cols", "٢٠٢٣").boundingBox();
    const second = await header(stage, "cols", "٢٠٢٤").boundingBox();
    expect(first && second && first.x > second.x).toBe(true);
    await expect(header(stage, "rows", "المجموع")).toBeVisible();
});

test("moves and walks the tree the way the arrows point", async ({ page }) => {
    const stage = await openExample(page, "rtl");
    await header(stage, "cols", "٢٠٢٣").focus();
    // Left goes on to the next column, on the left
    await page.keyboard.press("ArrowLeft");
    expect((await focused(page)).text).toBe("٢٠٢٤");
    await page.keyboard.press("ArrowRight");
    expect((await focused(page)).text).toBe("٢٠٢٣");
    // on an expanded row group, Right (pointing back, to the parent side) collapses it
    const north = rowOf(stage, "الشمال");
    await header(stage, "rows", "الشمال").focus();
    await page.keyboard.press("ArrowRight");
    await expect(north).toHaveAttribute("aria-expanded", "false");
    await page.keyboard.press("ArrowLeft");
    await expect(north).toHaveAttribute("aria-expanded", "true");
    await page.keyboard.press("ArrowLeft");
    expect((await focused(page)).text).toBe("الأثاث");
});
