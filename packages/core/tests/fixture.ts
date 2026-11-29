// The tests' shared data: a small orchard's harvest log, written for these tests. Every suite
// builds its model through `modelOf`, so the setup is never copied.
import {
    type AnyFeature,
    createPivotTableModel,
    type DefaultTypes,
    type PivotTableDocumentJson,
    type PivotTableModel,
    type PivotTableOptions,
} from "../src/index";

/** One picking of the orchard's log. */
export interface Picking {
    readonly orchard: string;
    readonly fruit: string;
    readonly season: number;
    readonly crates: number;
    readonly pickers: number;
    readonly grade?: string | null;
}

/** Twelve pickings across two orchards, three fruits and two seasons. */
export const HARVEST: readonly Picking[] = [
    {
        orchard: "North",
        fruit: "apple",
        season: 2024,
        crates: 10,
        pickers: 2,
        grade: "A",
    },
    {
        orchard: "North",
        fruit: "apple",
        season: 2025,
        crates: 14,
        pickers: 2,
        grade: "B",
    },
    {
        orchard: "North",
        fruit: "pear",
        season: 2024,
        crates: 6,
        pickers: 1,
        grade: "A",
    },
    { orchard: "North", fruit: "pear", season: 2025, crates: 4, pickers: 1 },
    {
        orchard: "North",
        fruit: "plum",
        season: 2025,
        crates: 8,
        pickers: 2,
        grade: null,
    },
    {
        orchard: "South",
        fruit: "apple",
        season: 2024,
        crates: 20,
        pickers: 4,
        grade: "A",
    },
    {
        orchard: "South",
        fruit: "apple",
        season: 2024,
        crates: 2,
        pickers: 1,
        grade: "C",
    },
    {
        orchard: "South",
        fruit: "apple",
        season: 2025,
        crates: 12,
        pickers: 3,
        grade: "B",
    },
    {
        orchard: "South",
        fruit: "plum",
        season: 2024,
        crates: 5,
        pickers: 1,
        grade: "null",
    },
    {
        orchard: "South",
        fruit: "plum",
        season: 2025,
        crates: 7,
        pickers: 2,
        grade: "A",
    },
    {
        orchard: "South",
        fruit: "pear",
        season: 2025,
        crates: 9,
        pickers: 2,
        grade: "B",
    },
    {
        orchard: "South",
        fruit: "pear",
        season: 2025,
        crates: 3,
        pickers: 1,
        grade: "B",
    },
];

/** A model over the harvest (or other records), with the options given. */
export function modelOf<const F extends readonly AnyFeature[] = []>(
    json: Partial<PivotTableDocumentJson> = {},
    options: Partial<PivotTableOptions<DefaultTypes, F>> = {},
): PivotTableModel<DefaultTypes, F> {
    return createPivotTableModel<DefaultTypes, F>(
        { version: 1, ...json },
        { records: HARVEST, ...options },
    );
}

/** Values to read a cell with: the first value of the document by default. */
export function cellOf(
    model: PivotTableModel,
    rowKey: readonly (string | number | boolean | null)[],
    colKey: readonly (string | number | boolean | null)[],
    valueId = model.get("pivot-table-json").values[0]?.id ?? "",
) {
    return model.get("cell-by", { rowKey, colKey, valueId })?.value;
}
