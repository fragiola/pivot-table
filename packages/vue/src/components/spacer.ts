import type { Axis } from "@fragiola/pivot-table";
import { defineComponent, h } from "vue";
import { useView } from "../composables/internal";
import { domProps } from "../utils/dom-props";

/**
 * @internal what stands for the lines a virtual window leaves out on one side: a row (`tr`) for
 * row lines, a cell (`td`) for column lines, sized by the core's structural style. It re-renders
 * alone when the window scrolls.
 */
export const Spacer = defineComponent(
    (props: { axis: Axis; side: "before" | "after" }) => {
        const view = useView("PivotTable.Rows", ({ engine }) => {
            const { axis, side } = props;
            return {
                attributes: domProps(
                    engine.get("part-attributes-by", {
                        part: "spacer",
                        axis,
                        side,
                    }),
                ),
                style: engine.get("style-by", { part: "spacer", axis, side }),
            };
        });
        return () =>
            h(props.axis === "rows" ? "tr" : "td", {
                ...view.value.attributes,
                style: view.value.style,
            });
    },
    { name: "PivotTableSpacer", props: ["axis", "side"] },
);
