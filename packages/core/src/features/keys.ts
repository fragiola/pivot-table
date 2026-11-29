// What each opt-in feature owns, by name only (Tree's and Query Builder's `FEATURE_KEYS`, D10): its
// commands and its `get` / `is` keys on the model and on the engine. The core reads this table to
// refuse what belongs to a feature that is not installed with the feature named (a `not_found`
// result; a read of one is `undefined`, a question `false`); the code of a feature lives only in its
// own entry (`@fragiola/pivot-table/<feature>`), which the root never imports. The features keep
// their state in the engine (a drag, a virtual window), so their model lists are empty.

/** One feature's keys. */
export interface FeatureKeys {
    readonly commands: readonly string[];
    readonly get: readonly string[];
    readonly is: readonly string[];
    readonly engineRun: readonly string[];
    readonly engineGet: readonly string[];
    readonly engineIs: readonly string[];
}

/** Every feature's keys, by the feature's factory name. */
export const FEATURE_KEYS: Readonly<Record<string, FeatureKeys>> =
    Object.freeze({
        dragAndDrop: {
            commands: [],
            get: [],
            is: [],
            engineRun: ["grab", "drop", "cancel-drag"],
            engineGet: ["drag"],
            engineIs: [],
        },
        virtualization: {
            commands: [],
            get: [],
            is: [],
            engineRun: [],
            engineGet: ["virtual-window"],
            engineIs: [],
        },
    });

/** The feature that owns a key of a list (`commands`, `get`, ...), if one does. */
export function featureOf(
    list: keyof FeatureKeys,
    key: string,
): string | undefined {
    for (const name in FEATURE_KEYS) {
        if (FEATURE_KEYS[name]?.[list].includes(key)) return name;
    }
    return undefined;
}
