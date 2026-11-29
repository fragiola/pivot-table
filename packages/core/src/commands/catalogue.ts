// Every command of the core, in the order `get("commands")` lists them.
import { batch } from "./batch";
import type { CommandDefinition } from "./define";
import { documentSet } from "./document";
import { fieldMove } from "./field";
import {
    filterClear,
    filterOnly,
    filterSet,
    filterToggleValue,
} from "./filter";
import {
    groupSetCollapsed,
    groupsCollapseAll,
    groupsExpandAll,
    groupToggle,
} from "./group";
import { layoutSet, orderSet, totalsSet } from "./layout";
import { recordsSet } from "./records";
import {
    valueAdd,
    valueMove,
    valueRemove,
    valueSetAggregator,
    valueSetFields,
    valuesSetAxis,
} from "./value";

/** The core's commands. */
export const CATALOGUE = [
    fieldMove,
    valueAdd,
    valueRemove,
    valueSetAggregator,
    valueSetFields,
    valueMove,
    valuesSetAxis,
    filterSet,
    filterToggleValue,
    filterOnly,
    filterClear,
    orderSet,
    groupToggle,
    groupSetCollapsed,
    groupsCollapseAll,
    groupsExpandAll,
    totalsSet,
    layoutSet,
    recordsSet,
    documentSet,
    batch,
] as unknown as readonly CommandDefinition[];
