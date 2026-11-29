// Type fixtures (compiled by `pnpm typecheck`, never run): the verbs are typed by their keys, by the
// app's registry and by the installed features, and `@ts-expect-error` marks what must not compile.
import {
    createPivotTableModel,
    type Feature,
    type PivotTableModel,
} from "../../src/index";

interface Sale {
    readonly region: string;
    readonly units: number;
}

interface Types {
    readonly record: Sale;
    readonly field: "region" | "units" | "month";
}

declare const model: PivotTableModel<Types>;

export function fixtures() {
    model.run("field.move", { field: "region", to: { area: "rows" } });
    // @ts-expect-error: a field the registry does not have
    model.run("field.move", { field: "zip", to: { area: "rows" } });
    // @ts-expect-error: an unknown command
    model.run("field.explode", {});
    // @ts-expect-error: an area that does not exist
    model.run("field.move", { field: "region", to: { area: "aside" } });
    model.run("filter.set", { field: "region", exclude: ["North", null] });
    // @ts-expect-error: a filter is an exclusion or an inclusion
    model.run("filter.set", { field: "region" });
    model.run("value.add", { aggregator: "sum", fields: ["units"] });
    // @ts-expect-error: a field the registry does not have
    model.run("value.add", { aggregator: "sum", fields: ["price"] });
    model.run("records.set", { records: [{ region: "East", units: 3 }] });
    // @ts-expect-error: a record of the wrong shape
    model.run("records.set", { records: [{ region: 3 }] });

    const added = model.run("value.add", { aggregator: "count", fields: [] });
    if (added.ok) added.value.valueId satisfies string;
    else
        added.error.code satisfies
            | "not_found"
            | "refused"
            | "vetoed"
            | "invalid_payload"
            | "middleware_error";

    model.get("pivot-table-json").version satisfies 1;
    model.get("pivot-table-json").rows satisfies readonly (
        | "region"
        | "units"
        | "month"
    )[];
    model.get("records")[0]?.units satisfies number | undefined;
    model.get("cell-records-by", { rowKey: [], colKey: [] })[0]
        ?.region satisfies string | undefined;
    model.get("visible-rows")[0]?.kind satisfies
        | "group"
        | "leaf"
        | "subtotal"
        | "total"
        | undefined;
    model.get("cell-by", { rowKey: ["East"], colKey: [], valueId: "v" })?.value;
    // @ts-expect-error: a key path holds scalars
    model.get("cell-by", { rowKey: [{}], colKey: [], valueId: "v" });
    // @ts-expect-error: a key that takes no payload
    model.get("table", {});
    // @ts-expect-error: a key that needs one
    model.get("field-values-by");
    model.is("group-collapsed", {
        axis: "rows",
        key: ["East"],
    }) satisfies boolean;
    // @ts-expect-error: an unknown question
    model.is("group-open", { axis: "rows", key: [] });

    model.use((ctx, next) => {
        if (ctx.command === "value.add")
            ctx.payload.fields satisfies ("region" | "units" | "month")[];
        return next();
    });
    model.subscribe((event) => {
        event.after.document.values satisfies readonly unknown[];
    });
}

/** A feature that adds model keys (none of the shipped ones do: theirs are the engine's). */
declare const grouping: Feature<
    { "bucket.add": { payload: { size: number }; result: { bucket: string } } },
    { buckets: { payload: undefined; result: readonly string[] } },
    { "bucket-empty": { bucket: string } }
>;

export function featureFixtures() {
    const withFeature = createPivotTableModel(
        { version: 1 },
        { records: [], features: [grouping] },
    );
    withFeature.run("bucket.add", { size: 2 });
    const result = withFeature.run("bucket.add", { size: 2 });
    if (result.ok) result.value.bucket satisfies string;
    withFeature.get("buckets") satisfies readonly string[];
    withFeature.is("bucket-empty", { bucket: "a" });
    withFeature.run("field.move", { field: "x", to: { area: "unused" } });

    const bare = createPivotTableModel({ version: 1 }, { records: [] });
    // @ts-expect-error: the feature is not installed
    bare.run("bucket.add", { size: 2 });
    // @ts-expect-error: the feature is not installed
    bare.get("buckets");
    // a model with features is a model
    const any: PivotTableModel = withFeature;
    any.get("table");
}
