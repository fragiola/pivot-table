// From Query Builder (fragiola/query-builder, packages/core/tests/bench/report.ts), same author and
// licence.
// The benches' report (`pnpm bench`): each hot path's median (D4), printed
// and, in CI, written to the job summary. A report, never a gate: no median fails a bench; the
// work-count tests of `pnpm test` guard the hot paths' behaviour.
import { appendFileSync } from "node:fs";

/** What a bench run returns that the report reads. */
interface BenchResult {
    readonly latency: { readonly p50: number; readonly samplesCount: number };
}

/** Reports a hot path's median (ms) and its sample count. */
export function report(hotPath: string, result: BenchResult): void {
    const { p50, samplesCount } = result.latency;
    const line = `| ${hotPath} | ${p50.toFixed(4)} ms | ${samplesCount} |`;
    process.stdout.write(`${line}\n`);
    const summary = process.env.GITHUB_STEP_SUMMARY;
    if (summary) appendFileSync(summary, `${line}\n`);
}
