// The root entry of @fragiola/pivot-table: the document, the model and its configuration.
// Features (`/drag-and-drop`, `/virtualization`) and the pure subpaths (`/derive`, `/export`,
// `/aggregators/stats`) live on their own entries and are never imported from here.
export type { Scalar } from "./document/scalar";
export { PIVOT_TABLE_DOCUMENT_VERSION } from "./document/version";
