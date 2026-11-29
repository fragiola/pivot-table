// The features a model was created with (D10): checked once (no name twice, every requirement
// installed) and kept in a module `WeakMap`, so the engine reads them without a new method on the
// model, whose surface stays its verbs.
import type { AnyFeature } from "./feature-types";

const installed = new WeakMap<object, readonly AnyFeature[]>();

/** Checks a feature list; throws naming the feature at fault. */
export function checkFeatures(features: readonly AnyFeature[]): void {
    const names = new Set<string>();
    for (const feature of features) {
        if (names.has(feature.name)) {
            throw new Error(`feature "${feature.name}" is installed twice`);
        }
        names.add(feature.name);
    }
    for (const feature of features) {
        for (const required of feature.requires ?? []) {
            if (!names.has(required)) {
                throw new Error(
                    `feature "${feature.name}" requires feature "${required}": install it too`,
                );
            }
        }
    }
}

/** Keeps a model's features. */
export function setFeatures(
    model: object,
    features: readonly AnyFeature[],
): void {
    installed.set(model, Object.freeze([...features]));
}

/** The features a model was created with (none for an object that is not a model). */
export const featuresOf = (model: object): readonly AnyFeature[] =>
    installed.get(model) ?? [];
