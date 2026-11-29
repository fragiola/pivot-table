import { defineConfig } from "tsdown";

export default defineConfig({
    // the root entry, and one entry per opt-in subpath (`@fragiola/pivot-table/<subpath>`) as the
    // Issues add them (`drag-and-drop`, `virtualization`, `derive`, `export`, `aggregators-stats`):
    // the root never imports a subpath's code (scripts/check-bundle.ts reads the built source maps)
    entry: {
        index: "src/index.ts",
        "aggregators-stats": "src/aggregators/stats/index.ts",
        derive: "src/derive/index.ts",
        export: "src/export/index.ts",
        "drag-and-drop": "src/features/drag-and-drop/index.ts",
        virtualization: "src/features/virtualization/index.ts",
    },
    format: "esm",
    platform: "browser",
    dts: true,
    sourcemap: true,
    clean: true,
});
