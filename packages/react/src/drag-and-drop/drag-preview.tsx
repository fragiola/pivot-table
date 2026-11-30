import type {
    AreaName,
    PartAttributes,
    StructuralStyle,
} from "@fragiola/pivot-table";
import type { DragState } from "@fragiola/pivot-table/drag-and-drop";
import * as React from "react";
import { usePivotTableContext } from "../context";
import { useView } from "../hooks/internal";
import { domProps } from "../utils/dom-props";
import { share } from "../utils/equal";
import { type DivPrimitiveProps, useRenderElement } from "../utils/use-render";

/** What the drag preview shows: the field dragged. */
export interface DragPreviewState {
    /** the field dragged */
    readonly field: string;
    /** the area it comes from */
    readonly from: AreaName;
}

/** The props of `DragPreview`. */
export interface DragPreviewProps extends DivPrimitiveProps<DragPreviewState> {
    /** what follows the pointer (the field's chip); `render` gets the field as state */
    children?: React.ReactNode;
}

/**
 * What follows the pointer during a pointer drag (with `dragAndDrop()`, D14): rendered only while
 * a field is dragged by pointer (a keyboard drag has none), with the field as its state
 * (`data-field`, `data-area`). The core places it: `position: fixed` and a `transform` that keeps
 * the point where the field was pressed under the pointer, moved once an animation frame, and
 * `pointer-events: none`. It alone hears the pointer: a move renders nothing else. Render it
 * inside the root, outside any transformed ancestor (which `position: fixed` would follow). Hidden
 * from assistive technology (the live region announces the drag).
 */
export function DragPreview(props: DragPreviewProps) {
    const view = useView("DragPreview", "drag-preview", ({ engine }) => {
        const drag = (
            engine.get as (key: string) => DragState | null | undefined
        )("drag");
        if (!drag || drag.keyboard) return null;
        return {
            state: { field: drag.field, from: drag.from },
            attributes: engine.get("part-attributes-by", {
                part: "drag-preview",
            }),
        };
    });
    if (!view) return null;
    return (
        <DragPreviewElement
            rest={props}
            state={view.state}
            attributes={view.attributes}
        />
    );
}

function DragPreviewElement(props: {
    rest: DragPreviewProps;
    state: DragPreviewState;
    attributes: PartAttributes;
}) {
    const { rest, state, attributes } = props;
    const { children, ...others } = rest;
    const style = usePreviewStyle();
    return useRenderElement("div", others, {
        state,
        props: { ...domProps(attributes), children },
        style: style && { ...style },
    });
}

/**
 * The preview's structural style, read again on the root's changes and on the preview's own
 * channel (the pointer, once a frame), and kept while it holds the same values.
 */
function usePreviewStyle(): StructuralStyle | undefined {
    const { engine, store } = usePivotTableContext("DragPreview");
    const cache = React.useRef<{
        readonly versions: string;
        readonly style: StructuralStyle | undefined;
    }>(null);
    const subscribe = React.useCallback(
        (listener: () => void) => {
            const stops = [
                store.subscribe(listener),
                store.preview.subscribe(listener),
            ];
            return () => {
                for (const stop of stops) stop();
            };
        },
        [store],
    );
    const get = () => {
        const versions = `${store.version()}:${store.preview.version()}`;
        const last = cache.current;
        if (last?.versions === versions) return last.style;
        const style = share(
            last?.style,
            engine.get("style-by", { part: "drag-preview" }),
        );
        cache.current = { versions, style };
        return style;
    };
    return React.useSyncExternalStore(subscribe, get, get);
}
