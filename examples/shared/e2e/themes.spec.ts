// From Query Builder (fragiola/query-builder, examples/shared/e2e/themes.spec.ts), itself from
// Calendar (fragiola/calendar, examples/shared/e2e/themes.spec.ts), same author and licence.
import { expect, type Page, test } from "@playwright/test";
import { header, openExample, part, THEMES } from "./helpers";

// The example themes (examples/shared/src/themes) are values every framework's examples read, so
// their checks run against each framework's embed: checked on computed styles (verify by
// compiling, not by reading class names).
//
// The themes change shape, not only colour: the table's frame, the density of its cells, the font,
// and the pivot table's own shapes (the grid lines' style, the headers' case, the compact tree's
// indentation). That is what shows a reader the package is headless: every look is the app's.

type ThemeName = (typeof THEMES)[number]["name"];

/** The shapes of the basic example: its frame, a cell, a column header, a nested row header. */
async function shapes(page: Page) {
    const frame = page.getByTestId("table-frame");
    const cell = part(page, "cell").first();
    const column = header(page, "cols", "2024");
    const nested = header(page, "rows", "Japan");
    const style = (
        locator: typeof cell,
        property:
            | "borderTopLeftRadius"
            | "fontFamily"
            | "paddingTop"
            | "borderTopStyle"
            | "textTransform"
            | "paddingInlineStart",
    ) => locator.evaluate((el, name) => getComputedStyle(el)[name], property);
    return {
        radius: await style(frame, "borderTopLeftRadius"),
        font: await style(part(page, "root").first(), "fontFamily"),
        density: await style(cell, "paddingTop"),
        grid: await style(cell, "borderTopStyle"),
        header: await style(column, "textTransform"),
        indent: await style(nested, "paddingInlineStart"),
    };
}

async function look(page: Page, theme: ThemeName) {
    await openExample(page, "basic", { theme });
    return shapes(page);
}

for (const theme of THEMES) {
    test(`${theme.name} loads, and its scheme reaches the page`, async ({
        page,
    }) => {
        await openExample(page, "basic", { theme: theme.name });
        await expect(page.locator("html")).toHaveAttribute(
            "data-theme",
            theme.scheme,
        );
        expect(
            await part(page, "root")
                .first()
                .evaluate((el) => getComputedStyle(el).colorScheme),
        ).toBe(theme.scheme);
    });
}

test("light and dark paint different cells with the same shapes", async ({
    page,
}) => {
    const paint = async (theme: "light" | "dark") => {
        await openExample(page, "basic", { theme });
        return {
            color: await part(page, "cell")
                .first()
                .evaluate((el) => getComputedStyle(el).backgroundColor),
            shapes: await shapes(page),
        };
    };
    const light = await paint("light");
    const dark = await paint("dark");
    expect(light.color).not.toBe(dark.color);
    expect(dark.shapes).toEqual(light.shapes);
});

test("ide: a square frame, solid grid lines, uppercase headers", async ({
    page,
}) => {
    const s = await look(page, "ide");
    expect(s.radius).toBe("0px");
    expect(s.grid).toBe("solid");
    expect(s.header).toBe("uppercase");
});

test("paper: a rounded frame, dotted grid lines, a serif face", async ({
    page,
}) => {
    const s = await look(page, "paper");
    expect(Number.parseFloat(s.radius)).toBeGreaterThan(12);
    expect(s.grid).toBe("dotted");
    expect(s.font).toMatch(/serif|Georgia|Palatino/i);
});

test("terminal: monospace, a square frame, dashed grid lines", async ({
    page,
}) => {
    const s = await look(page, "terminal");
    expect(s.radius).toBe("0px");
    expect(s.grid).toBe("dashed");
    expect(s.font).toMatch(/mono|Menlo|Consolas/i);
});

test("ide, paper and terminal differ from light in shape, not only colour", async ({
    page,
}) => {
    const light = await look(page, "light");
    expect(light.grid).toBe("solid");
    for (const theme of ["ide", "paper", "terminal"] as const) {
        const s = await look(page, theme);
        expect(s.density, theme).not.toBe(light.density);
        expect(s.indent, theme).not.toBe(light.indent);
        expect(s.radius, theme).not.toBe(light.radius);
        expect(s.font, theme).not.toBe(light.font);
    }
});
