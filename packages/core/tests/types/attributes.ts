// Type fixtures (compiled by `pnpm typecheck`, never run): a part's attributes type numbers, flags
// and text apart, and `@ts-expect-error` marks what must not compile.
import type { MutableAttributes, PartAttributes } from "../../src/index";
import { createPivotTableModel } from "../../src/index";

export function attributeFixtures(attributes: PartAttributes) {
    attributes["data-row-index"] satisfies number | undefined;
    attributes["aria-colcount"] satisfies number | undefined;
    attributes.tabindex satisfies number | undefined;
    attributes["data-subtotal"] satisfies "" | undefined;
    attributes["data-dragging"] satisfies "" | undefined;
    attributes["data-axis"] satisfies "rows" | "cols" | undefined;
    attributes["aria-expanded"] satisfies "true" | "false" | undefined;
    // @ts-expect-error: a position is a number, never text
    attributes["data-col-index"] satisfies string | undefined;
    // @ts-expect-error: a flag is "" or absent, never a number
    attributes["data-total"] satisfies number | undefined;
    // an attribute the library does not name stays a string or a number
    attributes["data-app"] satisfies string | number | undefined;

    const out: MutableAttributes = {};
    out["data-index"] = 2;
    out["data-drop-target"] = "";
    // @ts-expect-error: a flag is present as "", not "true"
    out["data-focused"] = "true";
    // @ts-expect-error: an index is a number
    out["data-row-index"] = "3";
    // @ts-expect-error: attributes are read-only for a part
    attributes.tabindex = 0;

    const model = createPivotTableModel({ version: 1 }, { records: [] });
    model.get("cell-attributes-by", { row: 0, col: 0 })["data-col-index"] satisfies
        | number
        | undefined;
}
