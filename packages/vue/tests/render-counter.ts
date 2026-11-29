// From Query Builder (fragiola/query-builder, packages/vue/tests/render-counter.ts), itself from
// Calendar (fragiola/calendar), same author and licence. Counts the components Vue renders: a global
// mixin counts each component's mount and update, a render each, by the component's name.
import type { ComponentOptions } from "vue";

/** What a counting window saw: the components rendered by name. */
export interface RenderCount {
    renders: number;
    byName: Record<string, number>;
}

let counting: RenderCount | null = null;

function counted(this: { $options: { name?: string } }) {
    if (!counting) return;
    counting.renders++;
    const name = this.$options.name ?? "anonymous";
    counting.byName[name] = (counting.byName[name] ?? 0) + 1;
}

/** Every component's mount and update (a render each): mount the app with it. */
export const COUNTER: ComponentOptions = {
    beforeMount: counted,
    beforeUpdate: counted,
};

/** Counts the components Vue renders for `run`, its flushes included. */
export async function countRenders(
    run: () => Promise<void> | void,
): Promise<RenderCount> {
    const count: RenderCount = { renders: 0, byName: {} };
    counting = count;
    try {
        await run();
        await flush();
    } finally {
        counting = null;
    }
    return count;
}

/** Waits for Vue's flushes (a change renders on the next microtask). */
export async function flush(): Promise<void> {
    for (let i = 0; i < 3; i++) await Promise.resolve();
}
