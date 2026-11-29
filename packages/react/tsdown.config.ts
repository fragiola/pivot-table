import { defineConfig } from "tsdown";

export default defineConfig({
    // the root entry and one entry per subpath of the core it mirrors
    // (`@fragiola/pivot-table-react/<subpath>`): the root never imports a subpath's code
    // (scripts/check-bundle.ts reads the built source maps)
    entry: {
        index: "src/index.ts",
        "aggregators-stats": "src/aggregators/stats/index.ts",
        derive: "src/derive/index.ts",
        export: "src/export/index.ts",
        "drag-and-drop": "src/drag-and-drop/index.ts",
        virtualization: "src/virtualization/index.ts",
    },
    format: "esm",
    platform: "browser",
    dts: true,
    sourcemap: true,
    clean: true,
    // the declarations are built from src only: tsconfig.json also takes in the tests and the
    // configs, which import the repo's scripts/, and their declarations would be written there
    tsconfig: "tsconfig.build.json",
});
