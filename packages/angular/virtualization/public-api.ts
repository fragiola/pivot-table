// @fragiola/pivot-table-angular/virtualization: the virtualization feature (`virtualization(options)`,
// the core's, re-exported) and `injectVirtualWindow`. The root's `*pivotTableRows` and
// `*pivotTableRowCell` render a window by its key, with no code of the feature: installing it is
// enough.
export * from "@fragiola/pivot-table/virtualization";
export { injectVirtualWindow } from "./inject-virtual-window";
