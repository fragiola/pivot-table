// What the injection functions share: an entity given as a value or a getter.

/** An entity as an injection function takes it: a value, or a getter read when it is needed. */
export type ValueOrGetter<V> = V | (() => V);

/** A value given as a value or a getter, as a getter. */
export const getter =
    <V>(value: ValueOrGetter<V>) =>
    (): V =>
        typeof value === "function" ? (value as () => V)() : value;
