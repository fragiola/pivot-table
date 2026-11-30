// Saving and restoring a pivot table's configuration, as app code: the package ships no
// persistence, so where and when to save is the app's. The configuration is a plain document
// (`model.get("pivot-table-json")`, or what `onConfigChange` hears); `validatePivotTable` says
// whether a saved one still loads. Copy this file and change it freely.
import {
    type PivotTableDocument,
    type PivotTableDocumentJson,
    validatePivotTable,
} from "@fragiola/pivot-table-angular";

/**
 * The saved configuration under `key`, or undefined: nothing saved, storage blocked, bad JSON, or
 * a document the model would refuse (`validatePivotTable` lists why).
 */
export function restoreConfig(key: string): PivotTableDocumentJson | undefined {
    try {
        const text = window.localStorage.getItem(key);
        if (text === null) return undefined;
        const json: unknown = JSON.parse(text);
        return validatePivotTable(json).length === 0
            ? (json as PivotTableDocumentJson)
            : undefined;
    } catch {
        return undefined;
    }
}

/** Saves a configuration under `key` (storage blocked: nothing). */
export function saveConfig(
    key: string,
    config: PivotTableDocumentJson | PivotTableDocument,
): void {
    try {
        window.localStorage.setItem(key, JSON.stringify(config));
    } catch {
        // private mode or a full storage: the table stays on screen, unsaved
    }
}

/** Forgets the configuration saved under `key`. */
export function forgetConfig(key: string): void {
    try {
        window.localStorage.removeItem(key);
    } catch {
        // storage blocked: nothing was saved
    }
}
