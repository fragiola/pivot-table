// From Query Builder (fragiola/query-builder, examples/angular/vitest.config.ts), itself from Calendar
// (fragiola/calendar, examples/angular/vitest.config.ts), same author and licence.
import { join } from "node:path";
import angular from "@analogjs/vite-plugin-angular";
import { defineConfig } from "vitest/config";
import { examplesTestResolve } from "./vite.shared.ts";

export default defineConfig({
    // the components compile as in the app
    plugins: [
        angular({ tsconfig: join(import.meta.dirname, "tsconfig.spec.json") }),
    ],
    // the packages from their sources, not their dist, in either environment
    ...examplesTestResolve(),
    test: {
        name: "examples-angular",
        // the contract tests read files
        environment: "node",
        include: ["tests/**/*.test.ts"],
        setupFiles: ["tests/setup.ts"],
    },
});
