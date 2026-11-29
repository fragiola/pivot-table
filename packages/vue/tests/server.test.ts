// @vitest-environment node
// A server render has the part attributes, the roles, the positions, the tab stop and the values:
// they come from the state alone (D7), so the first paint is the table before any script runs; and
// it subscribes to nothing and runs no command (the subscriptions start before a mount, which a
// server never does).
import { describe, expect, it } from "vitest";
import { createSSRApp, h } from "vue";
import { renderToString } from "vue/server-renderer";
import { virtualization } from "../src/virtualization";
import { App, modelOf } from "./pivot-table";

/** The server's HTML, without Vue's fragment markers (`<!--[-->`). */
const render = async (model: ReturnType<typeof modelOf>) =>
    (await renderToString(createSSRApp(() => h(App, { model })))).replaceAll(
        /<!--.*?-->/g,
        "",
    );

describe("a server render", () => {
    it("has the parts, the roles, the paths, the tab stop and the values", async () => {
        const model = modelOf();
        const commits: string[] = [];
        model.subscribe((event) => commits.push(event.command));
        const html = await render(model);
        expect(html).toContain('data-pivot-table-part="root"');
        expect(html).toContain('role="treegrid"');
        expect(html).toMatch(
            /<tr[^>]*aria-expanded="true"[^>]*data-pivot-table-path="\/0"/,
        );
        expect(html).toMatch(
            /<th[^>]*role="columnheader"[^>]*data-col-index="1"[^>]*tabindex="0"/,
        );
        expect(html).toMatch(
            /<td[^>]*role="gridcell"[^>]*data-row-index="1"[^>]*data-col-index="1"[^>]*>13<\/td>/,
        );
        expect(html).toContain(">Dockside</th>");
        expect(commits).toEqual([]);
    });

    it("renders a virtual window of the size given for the server", async () => {
        const model = modelOf(
            {},
            {
                features: [
                    virtualization({
                        rowSize: 20,
                        overscan: 0,
                        initialViewport: { width: 800, height: 60 },
                    }),
                ],
            },
        );
        const html = await render(model);
        expect(html).toContain('aria-rowcount="13"');
        expect(
            html.match(/<tr[^>]*data-pivot-table-part="row"/g)?.length,
        ).toBeLessThan(13);
        expect(html).toContain('data-pivot-table-part="spacer"');
    });
});
