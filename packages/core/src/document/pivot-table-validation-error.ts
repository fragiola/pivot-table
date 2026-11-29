import type { ValidationIssue } from "../schema/json-schema";

/** Thrown by `createPivotTableModel` on an invalid document: every issue, each at its JSON path. */
export class PivotTableValidationError extends Error {
    readonly issues: readonly ValidationIssue[];

    constructor(issues: readonly ValidationIssue[]) {
        const [first] = issues;
        super(`Invalid pivot table document: ${first?.path} ${first?.message}`);
        this.name = "PivotTableValidationError";
        this.issues = issues;
    }
}
