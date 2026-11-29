// From Query Builder (fragiola/query-builder, packages/vue/src/utils/memo-slot.ts), itself from
// Calendar (fragiola/calendar, packages/vue/src/utils/memo-call.ts), same author and licence; named
// as packages/react's `memo-call.tsx`. A collection part's per-item call of the app's scoped slot
// (React's children function), each call a component of its own: Vue renders it again when its slot
// or its argument is another object (the parts keep each item's object while it holds the same
// data), or when a reactive value the slot read changes (Vue tracks the slot's reads in this
// component's render), so app state the slot reads is never stale.
//
// A template's slot is compiled again on every render of its component, but Vue marks one that
// reads nothing but its scope and reactive state as stable (`SlotFlags.STABLE`, the flag Vue itself
// skips a child's update on), so a stable slot is handed as one function for the part's life and
// only a changed item calls it again. Any other slot (a dynamic one: under a `v-for` or a `v-if`; a
// render function's, which Vue wraps anew on every render) is handed as is, so every item renders
// again with it, as a new inline function does in React (`$stable: true` on a render function's
// slots keeps them, Vue's own hint).
import {
    type ComponentInternalInstance,
    defineComponent,
    getCurrentInstance,
    type VNodeChild,
} from "vue";

/** Vue's flag on a template's compiled slots that read only their scope and reactive state. */
const STABLE = 1;

/** A slot as a collection part calls it. */
export type SlotCall<Scope> = (scope: Scope) => VNodeChild;

/**
 * Whether the current component's slots are a template's stable ones: the flag the compiled slots
 * object carries on the component's vnode (Vue keeps it on the instance's slots only when the
 * parent's render is compiled too, and a primitive renders through `h`), or `$stable`.
 */
function stable(instance: ComponentInternalInstance | null): boolean {
    const children = instance?.vnode.children as {
        _?: unknown;
        $stable?: unknown;
    } | null;
    return children?._ === STABLE || children?.$stable === true;
}

/**
 * @internal the function a collection part hands its calls (call it in `setup`): one for the
 * part's life when its slots are stable (it calls the slot the part holds now), the slot itself
 * otherwise
 */
export function memoSlot<Scope>(
    slots: Readonly<Record<string, unknown>>,
): () => SlotCall<Scope> | undefined {
    const instance = getCurrentInstance();
    const call: SlotCall<Scope> = (scope) =>
        (slots.default as SlotCall<Scope> | undefined)?.(scope);
    return () => {
        const slot = slots.default as SlotCall<Scope> | undefined;
        if (!slot) return undefined;
        return stable(instance) ? call : slot;
    };
}

/**
 * @internal `call({ [name]: arg })`, rendered again only when `call` or `arg` is another object (or
 * what the slot read changed)
 */
export const MemoCall = defineComponent(
    (props: {
        call: SlotCall<Record<string, unknown>> | undefined;
        name: string;
        arg: unknown;
    }) =>
        () =>
            props.call?.({ [props.name]: props.arg }),
    { name: "PivotTableMemoCall", props: ["call", "name", "arg"] },
);
