// The scale the heatmap's cells read, provided by index.vue: every cell's, their row's, or their
// column's.
import type { InjectionKey, Ref } from "vue";

export type Scope = "all" | "row" | "col";

export const SCOPE: InjectionKey<Readonly<Ref<Scope>>> =
    Symbol("heatmap-scope");
