// The scale the heatmap's cells read, provided by index.ts: every cell's, their row's, or their
// column's.
import { InjectionToken, type Signal } from "@angular/core";

export type Scope = "all" | "row" | "col";

export const SCOPE = new InjectionToken<Signal<Scope>>("heatmap-scope");
