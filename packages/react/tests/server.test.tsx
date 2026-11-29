// @vitest-environment node
// A server render has the part attributes, the roles, the positions, the tab stop and the values:
// they come from the state alone (D7), so the first paint is the table before any script runs.
import { renderToString } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { virtualization } from "../src/virtualization";
import { App, modelOf } from "./pivot-table";

describe("a server render", () => {
    it("has the parts, the roles, the paths, the tab stop and the values", () => {
        const html = renderToString(<App model={modelOf()} />);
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
    });

    it("renders a virtual window of the size given for the server", () => {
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
        const html = renderToString(<App model={model} />);
        expect(html).toContain('aria-rowcount="13"');
        expect(
            html.match(/<tr[^>]*data-pivot-table-part="row"/g)?.length,
        ).toBeLessThan(13);
        expect(html).toContain('data-pivot-table-part="spacer"');
    });
});
