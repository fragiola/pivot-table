// Type fixtures (compiled by `pnpm typecheck`, never run): each command's JSON Schema, read back as
// a type with FromSchema, is the command's payload type (and result type), and the document's
// schema is `PivotTableDocumentJson`. A schema that drifts from its type fails the typecheck.
// Shaped like Query Builder's (fragiola/query-builder, packages/core/tests/types/schemas.ts),
// same author and licence.
import type { batch } from "../../src/commands/batch";
import type {
    CommandName,
    PayloadOf,
    ResultOf,
} from "../../src/commands/command-types";
import type { documentSet } from "../../src/commands/document";
import type { fieldMove } from "../../src/commands/field";
import type {
    filterClear,
    filterOnly,
    filterSet,
    filterToggleValue,
} from "../../src/commands/filter";
import type {
    groupSetCollapsed,
    groupsCollapseAll,
    groupsExpandAll,
    groupToggle,
} from "../../src/commands/group";
import type { layoutSet, orderSet, totalsSet } from "../../src/commands/layout";
import type { recordsSet } from "../../src/commands/records";
import type {
    valueAdd,
    valueMove,
    valueRemove,
    valueSetAggregator,
    valueSetFields,
    valuesSetAxis,
} from "../../src/commands/value";
import type { pivotTableSchema } from "../../src/document/pivot-table-schema";
import type { PivotTableDocumentJson } from "../../src/document/pivot-table-types";
import type { FromSchema } from "../../src/schema/from-schema";
import type { JsonValue } from "../../src/schema/json-schema";

/** Mutually assignable, with the same keys. */
type Same<A, B> = [A] extends [B]
    ? [B] extends [A]
        ? [keyof A] extends [keyof B]
            ? [keyof B] extends [keyof A]
                ? true
                : false
            : false
        : false
    : false;

type Check<
    C extends CommandName,
    D extends { payloadSchema: unknown; resultSchema: unknown },
> = [
    Same<FromSchema<D["payloadSchema"]>, PayloadOf<C>>,
    Same<FromSchema<D["resultSchema"]>, ResultOf<C>>,
];

/** Compiles only when every entry is `[true, true]`. */
export type SchemasMatchTypes = [
    Check<"field.move", typeof fieldMove>,
    Check<"value.add", typeof valueAdd>,
    Check<"value.remove", typeof valueRemove>,
    Check<"value.set-aggregator", typeof valueSetAggregator>,
    Check<"value.set-fields", typeof valueSetFields>,
    Check<"value.move", typeof valueMove>,
    Check<"values.set-axis", typeof valuesSetAxis>,
    Check<"filter.set", typeof filterSet>,
    Check<"filter.toggle-value", typeof filterToggleValue>,
    Check<"filter.only", typeof filterOnly>,
    Check<"filter.clear", typeof filterClear>,
    Check<"order.set", typeof orderSet>,
    Check<"group.toggle", typeof groupToggle>,
    Check<"group.set-collapsed", typeof groupSetCollapsed>,
    Check<"groups.collapse-all", typeof groupsCollapseAll>,
    Check<"groups.expand-all", typeof groupsExpandAll>,
    Check<"totals.set", typeof totalsSet>,
    Check<"layout.set", typeof layoutSet>,
    Check<"document.set", typeof documentSet>,
    Check<"batch", typeof batch>,
    // the records are any JSON to the schema (each record's shape is checked by the reducer), and
    // the app's record type to the payload
    [
        Same<
            FromSchema<(typeof recordsSet)["payloadSchema"]>,
            { records: JsonValue[] }
        >,
        Same<
            FromSchema<(typeof recordsSet)["resultSchema"]>,
            ResultOf<"records.set">
        >,
    ],
] extends [true, true][]
    ? true
    : false;

export const schemasMatchTypes: SchemasMatchTypes = true;

/** The document's schema is the JSON type. */
export const documentMatches: Same<
    FromSchema<typeof pivotTableSchema>,
    PivotTableDocumentJson
> = true;
