// From Query Builder (fragiola/query-builder, packages/vue/src/utils/primitive.ts), itself from
// Calendar (fragiola/calendar), its copy of Tree's and Dockable's, same author and licence.
import {
    type DefineSetupFnComponent,
    defineComponent,
    type ObjectEmitsOptions,
    type SlotsType,
    type VNode,
    type VNodeChild,
} from "vue";
import type { AsProp } from "./render";

/** A slot function: what a scoped slot of a primitive receives, and the nodes it renders. */
export type SlotFunction<Scope> = (scope: Scope) => VNode[];

/** No events: every listener a primitive takes is a fallthrough attribute. */
export type NoEmits = Record<never, never>;

/**
 * A primitive's public type: a component taking `Props` (plus any fallthrough attribute) with the
 * scoped slots `Slots` and the events `Emits` (`PivotTable.Root`'s `update:config` and `announce`).
 */
export type PivotTableComponent<
    Props extends object,
    Slots extends object,
    Emits extends ObjectEmitsOptions = NoEmits,
> = DefineSetupFnComponent<Props, Emits, SlotsType<Slots>>;

/** The props every primitive accepts on top of its own: `as` replaces its element. */
export interface PrimitiveProps {
    /** the tag or component rendered instead of the primitive's element (never `asChild`) */
    as?: AsProp | undefined;
}

/** What a primitive's setup receives with its props. */
export interface PrimitiveContext<Slots> {
    /** the fallthrough attributes: `class`, `style`, listeners, ARIA, `data-*`, … */
    attrs: Record<string, unknown>;
    slots: { readonly [K in keyof Slots]?: Slots[K] };
    /** emits one of the primitive's events */
    emit: (event: string, ...args: unknown[]) => void;
}

/**
 * Defines a primitive: a component with `inheritAttrs: false` (it merges the fallthrough attributes
 * itself), the props named in `props` and the events named in `emits`.
 */
export function definePrimitive<
    Props extends object,
    Slots extends object,
    Emits extends ObjectEmitsOptions = NoEmits,
>(
    name: string,
    props: readonly (keyof Props & string)[],
    setup: (props: Props, context: PrimitiveContext<Slots>) => () => VNodeChild,
    emits: readonly string[] = [],
): PivotTableComponent<Props, Slots, Emits> {
    return defineComponent({
        name: `PivotTable${name}`,
        inheritAttrs: false,
        props: [...props],
        emits: [...emits],
        setup(componentProps, { attrs, slots, emit }) {
            return setup(componentProps as unknown as Props, {
                attrs,
                slots: slots as PrimitiveContext<Slots>["slots"],
                emit: emit as PrimitiveContext<Slots>["emit"],
            });
        },
    }) as unknown as PivotTableComponent<Props, Slots, Emits>;
}
