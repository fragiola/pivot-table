// `defineFeature` (`../guidelines/architecture/features.md`, D10): an app's or a library's own
// feature, typed with the keys it adds. The shipped features are made the same way.
import type {
    EngineKit,
    Feature,
    FeatureEngine,
    NoKeys,
} from "./feature-types";

/** What `defineFeature` takes: the feature, and the types of what it adds. */
export interface FeatureTypes {
    commands?: object;
    get?: object;
    is?: object;
    run?: object;
    engineGet?: object;
}

type Or<T, D> = unknown extends T ? D : T extends undefined ? D : T;

/**
 * Makes a feature (`Types` names the keys it adds): a frozen object, the same for every engine.
 *
 * ```ts
 * export const highlight = () =>
 *     defineFeature<{ run: { highlight: GridPosition } }>({ name: "highlight", engine: (kit) => ({ ... }) });
 * ```
 */
export function defineFeature<Types extends FeatureTypes = FeatureTypes>(spec: {
    readonly name: string;
    readonly requires?: readonly string[];
    /** its handlers take their payloads from `Types["run"]` and `Types["engineGet"]` */
    readonly engine?: (
        kit: EngineKit,
    ) => FeatureEngine<
        Or<Types["run"], NoKeys>,
        Or<Types["engineGet"], NoKeys>
    >;
}): Feature<
    Or<Types["commands"], NoKeys>,
    Or<Types["get"], NoKeys>,
    Or<Types["is"], NoKeys>,
    Or<Types["run"], NoKeys>,
    Or<Types["engineGet"], NoKeys>
> {
    return Object.freeze({ ...spec });
}
