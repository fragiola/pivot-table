// Type fixtures (compiled by `pnpm typecheck`, never run): a feature's engine handlers take their
// payloads and results from the keys `defineFeature` names, with no annotation, and
// `@ts-expect-error` marks what must not compile.
import { defineFeature, type GridPosition } from "../../src/index";

export function featureFixtures() {
    defineFeature<{
        run: { mark: GridPosition; clear: undefined };
        engineGet: {
            marked: { payload: undefined; result: GridPosition | null };
        };
    }>({
        name: "mark",
        engine() {
            let at: GridPosition | null = null;
            return {
                run: {
                    mark: (position, dry) => {
                        position.rowIndex satisfies number;
                        dry satisfies boolean;
                        if (!dry) at = position;
                        return { ok: true, value: position };
                    },
                    clear: (payload) => {
                        payload satisfies undefined;
                        at = null;
                        return { ok: true, value: null };
                    },
                },
                get: { marked: () => at },
            };
        },
    });

    defineFeature<{ run: { mark: GridPosition } }>({
        name: "wrong-payload",
        // @ts-expect-error: the payload is a position, not a string
        engine: () => ({
            run: {
                mark: (position: string) => ({ ok: true, value: position }),
            },
        }),
    });

    defineFeature<{ run: { mark: GridPosition } }>({
        name: "missing-handler",
        // @ts-expect-error: every action it names has a handler
        engine: () => ({ run: {} }),
    });

    defineFeature<{
        engineGet: { marked: { payload: undefined; result: number } };
    }>({
        name: "wrong-result",
        // @ts-expect-error: the read gives what engineGet says
        engine: () => ({
            get: { marked: () => "x" },
        }),
    });
}
