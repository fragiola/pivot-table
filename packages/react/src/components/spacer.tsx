import type { Axis } from "@fragiola/pivot-table";
import { useView } from "../hooks/internal";
import { domProps } from "../utils/dom-props";

/**
 * @internal what stands for the lines a virtual window leaves out on one side: a row (`tr`) for
 * row lines, a cell (`td`) for column lines, sized by the core's structural style. It re-renders
 * alone when the window scrolls.
 */
export function Spacer(props: { axis: Axis; side: "before" | "after" }) {
    const { axis, side } = props;
    const [attributes, style] = useView(
        "PivotTable.Rows",
        `spacer:${axis}:${side}`,
        ({ engine }) =>
            [
                engine.get("part-attributes-by", {
                    part: "spacer",
                    axis,
                    side,
                }),
                engine.get("style-by", { part: "spacer", axis, side }),
            ] as const,
    );
    const Tag = axis === "rows" ? "tr" : "td";
    return <Tag {...domProps(attributes)} style={style && { ...style }} />;
}
