// From Query Builder (fragiola/query-builder, examples/shared/e2e/smoke.spec.ts), itself from
// Calendar (fragiola/calendar, examples/shared/e2e/smoke.spec.ts), same author and licence.
import { expect, test } from "@playwright/test";
import {
    axeViolations,
    collectErrors,
    EXAMPLES,
    openExample,
    reset,
    THEMES,
} from "./helpers";

// Every example mounts, logs no error and has no axe violation in its pivot table, in every
// theme (there are five), and comes back after the site's Reset; a new example folder is covered
// without touching this file.

for (const example of EXAMPLES) {
    for (const theme of THEMES) {
        test(`${example.slug} renders in ${theme.name}, axe clean`, async ({
            page,
        }) => {
            const errors = collectErrors(page);
            const stage = await openExample(page, example.slug, {
                theme: theme.name,
            });
            // the table is named (its name is the app's), and has one tab stop
            const table = stage.locator('[data-pivot-table-part="table"]');
            await expect(table.first()).toHaveAccessibleName(/.+/);
            await expect(table.first().locator('[tabindex="0"]')).toHaveCount(
                1,
            );
            expect(await axeViolations(page)).toEqual([]);
            // the site's Reset reloads the frame: the example must come back
            await reset(page);
            expect(errors).toEqual([]);
        });
    }
}
