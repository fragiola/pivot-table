// A feature (`../guidelines/architecture/features.md`, D10): a plain object made by a factory on its
// own subpath (`dragAndDrop()`, `virtualization()`), given to the model once, at creation. What a
// feature contributes to the engine (keys at named hook points, presses, part attributes) comes
// with the engine (Issue #3); the model keeps the list, checks the requirements and types its
// verbs with the keys the features add (types only, no bytes).

/**
 * A feature: its factory name, the features it builds on, and the types of the model keys it adds
 * (`Commands` maps a command to `{ payload, result }`, `Get` a read to `{ payload, result }`, `Is` a
 * question to its payload).
 */
export interface Feature<
    Commands extends object = object,
    Get extends object = object,
    Is extends object = object,
> {
    readonly name: string;
    /** the features it needs, by name: a missing one fails at creation */
    readonly requires?: readonly string[];
    /** type only */
    readonly types?: {
        readonly commands: Commands;
        readonly get: Get;
        readonly is: Is;
    };
}

/** Any feature. */
export type AnyFeature = Feature<object, object, object>;

type Union<U> = (U extends unknown ? (x: U) => void : never) extends (
    x: infer I,
) => void
    ? I
    : never;

/** The commands the features of a list add. */
export type FeatureCommandsOf<F extends readonly AnyFeature[]> = Union<
    F[number] extends Feature<infer C, object, object> ? C : never
>;

/** The `get` keys the features of a list add. */
export type FeatureGetOf<F extends readonly AnyFeature[]> = Union<
    F[number] extends Feature<object, infer G, object> ? G : never
>;

/** The `is` keys the features of a list add. */
export type FeatureIsOf<F extends readonly AnyFeature[]> = Union<
    F[number] extends Feature<object, object, infer I> ? I : never
>;
