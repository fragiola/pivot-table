// The computation's work counts (D4): how many times each stage ran and how many records were
// pushed into accumulators. Not exported by any entry; the work-count tests read it, so "a collapse
// touches no accumulator" is a test, not a promise.

/** The work done since the last reset. */
export const WORK = {
    index: 0,
    filter: 0,
    group: 0,
    aggregate: 0,
    pushes: 0,
    order: 0,
    flatten: 0,
};

/** Puts every count back to zero. */
export function resetWork(): void {
    for (const key in WORK) WORK[key as keyof typeof WORK] = 0;
}
