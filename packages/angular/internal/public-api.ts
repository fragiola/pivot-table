// The entry of @fragiola/pivot-table-angular/internal: what the main entry's directives and the
// `/drag-and-drop` and `/virtualization` entries share (the injection tokens, the per-root store, a
// part's wiring, the virtual window by key). ng-packagr builds each entry point from its own
// folder, and an entry imports another only through its public API: the main entry and the
// features' entries import these from here.
// Not an app's API: it may change in any release.

export * from "./utils/context";
export * from "./utils/equal";
export * from "./utils/part";
export * from "./utils/view-store";
export * from "./utils/virtual-window";
