import { expect, test } from "@playwright/test";
import { cellTexts, header, openExample, rowOf } from "../helpers";

// custom-aggregator: an app-defined aggregator with an option, beside sum and the median.

test("shows the custom share beside the sum and the median", async ({
    page,
}) => {
    const stage = await openExample(page, "custom-aggregator");
    for (const name of [
        "Sum of Revenue",
        "Median order",
        "Orders over $1,000",
    ]) {
        await expect(header(stage, "cols", name)).toBeVisible();
    }
    const [sum, median, share] = await cellTexts(rowOf(stage, "Tech"));
    expect(sum).toMatch(/^\$[\d,]+$/);
    expect(median).toMatch(/^\$[\d,]+$/);
    expect(share).toMatch(/^\d+(\.\d)?%$/);
    // nothing in the office supplies sells for more than $1,000
    expect((await cellTexts(rowOf(stage, "Office")))[2]).toBe("0%");
});
