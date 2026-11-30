// The model's bus (`../guidelines/architecture/model-api.md`): the five verbs, middleware, events,
// batches, dry runs and untrusted JSON. A command never throws on bad input.
import { describe, expect, it } from "vitest";
import {
    type CommandEvent,
    createPivotTableModel,
    PivotTableValidationError,
    veto,
} from "../../src/index";
import { HARVEST, modelOf } from "../fixture";

describe("the model's surface", () => {
    it("is exactly the verbs, use, subscribe and dispatch", () => {
        expect(Object.keys(modelOf()).sort()).toEqual(
            [
                "can",
                "check",
                "dispatch",
                "get",
                "is",
                "run",
                "subscribe",
                "use",
            ].sort(),
        );
        expect(Object.isFrozen(modelOf())).toBe(true);
    });

    it("binds its verbs", () => {
        const { run, get } = modelOf();
        expect(run("totals.set", { rows: false }).ok).toBe(true);
        expect(get("pivot-table-json").totals.rows).toBe(false);
    });

    it("loads in plain Node, with no DOM", () => {
        expect(typeof globalThis.document).toBe("undefined");
        expect(modelOf({ rows: ["fruit"] }).get("visible-rows")).toHaveLength(
            4,
        );
    });

    it("throws on invalid records at load, with the path", () => {
        expect(() =>
            createPivotTableModel(
                { version: 1 },
                { records: [{ a: 1 }, "x"] as never },
            ),
        ).toThrow(PivotTableValidationError);
    });

    it("reads nothing for an unknown key, nor for one on the prototype", () => {
        const model = modelOf();
        const get = model.get as (key: string) => unknown;
        const is = model.is as (key: string) => boolean;
        expect(get("nope")).toBe(undefined);
        expect(get("toString")).toBe(undefined);
        expect(is("nope")).toBe(false);
        expect(is("constructor")).toBe(false);
    });
});

describe("commands never throw", () => {
    it("returns not_found for an unknown command", () => {
        expect(modelOf().run("tab.close" as never, {} as never)).toEqual({
            ok: false,
            error: { code: "not_found", message: 'no command "tab.close"' },
        });
    });

    it("returns invalid_payload with the issues for a bad payload", () => {
        const result = modelOf().run("field.move", {
            field: "",
            to: { area: "aside" },
        } as never);
        expect(result).toMatchObject({
            ok: false,
            error: {
                code: "invalid_payload",
                path: "/field",
                issues: [
                    { path: "/field", message: "must not be empty" },
                    {
                        path: "/to/area",
                        message: 'must be one of ["rows","cols","unused"]',
                    },
                ],
            },
        });
    });

    it("dispatches untrusted JSON, validating the envelope first", () => {
        const model = modelOf();
        for (const envelope of [
            null,
            3,
            "x",
            [],
            {},
            { command: "" },
            { command: 1 },
            { command: "batch", extra: 1 },
        ]) {
            expect(model.dispatch(envelope).ok).toBe(false);
        }
        expect(
            model.dispatch({ command: "batch", payload: { commands: "x" } }),
        ).toMatchObject({
            ok: false,
            error: { code: "invalid_payload" },
        });
        expect(model.dispatch({ command: "nope", payload: {} })).toMatchObject({
            ok: false,
            error: { code: "not_found" },
        });
        expect(
            model.dispatch({
                command: "field.move",
                payload: { field: "fruit", to: { area: "rows" } },
            }),
        ).toEqual({
            ok: true,
            value: { field: "fruit" },
        });
    });

    it("returns a refusal for a refused move through dispatch", () => {
        const model = modelOf(
            {},
            { fields: [{ name: "crates", areas: ["values"] }] },
        );
        expect(
            model.dispatch({
                command: "field.move",
                payload: { field: "crates", to: { area: "rows" } },
            }),
        ).toMatchObject({
            ok: false,
            error: { code: "refused" },
        });
    });

    it("turns an app callback that throws into a refusal, leaving the state", () => {
        const model = modelOf(
            {},
            {
                fields: [
                    {
                        name: "broken",
                        derive: () => {
                            throw new Error("boom");
                        },
                    },
                ],
            },
        );
        const before = model.get("pivot-table-json");
        expect(
            model.run("field.move", { field: "fruit", to: { area: "rows" } }),
        ).toEqual({
            ok: false,
            error: { code: "refused", message: "Error: boom" },
        });
        expect(model.get("pivot-table-json")).toBe(before);
    });
});

describe("middleware", () => {
    it("runs outermost first and may veto", () => {
        const model = modelOf();
        const order: string[] = [];
        model.use((_, next) => {
            order.push("outer");
            return next();
        });
        const remove = model.use((ctx, next) => {
            order.push("inner");
            if (ctx.command === "field.move" && ctx.payload.field === "fruit")
                return veto("Not fruit.");
            return next();
        });
        expect(
            model.run("field.move", { field: "fruit", to: { area: "rows" } }),
        ).toEqual({
            ok: false,
            error: { code: "vetoed", message: "Not fruit." },
        });
        expect(order).toEqual(["outer", "inner"]);
        remove();
        expect(
            model.run("field.move", { field: "fruit", to: { area: "rows" } })
                .ok,
        ).toBe(true);
    });

    it("may rewrite the payload, which is validated again", () => {
        const model = modelOf();
        model.use((ctx, next) => {
            if (ctx.command === "value.add")
                ctx.payload = { ...ctx.payload, index: -1 };
            return next();
        });
        expect(
            model.run("value.add", { aggregator: "count", fields: [] }),
        ).toMatchObject({
            ok: false,
            error: { code: "invalid_payload", path: "/index" },
        });
    });

    it("sees the dry run, the meta, the transient flag and the reads", () => {
        const model = modelOf({ rows: ["fruit"] });
        const seen: unknown[] = [];
        model.use((ctx, next) => {
            seen.push([
                ctx.command,
                ctx.dryRun,
                ctx.meta,
                ctx.transient,
                ctx.get("pivot-table-json").rows,
            ]);
            return next();
        });
        model.can("totals.set", { rows: false });
        model.run(
            "totals.set",
            { rows: false },
            { meta: "m", transient: true },
        );
        expect(seen).toEqual([
            ["totals.set", true, undefined, false, ["fruit"]],
            ["totals.set", false, "m", true, ["fruit"]],
        ]);
    });

    it("turns a middleware that throws into middleware_error", () => {
        const model = modelOf();
        model.use(() => {
            throw new Error("bad");
        });
        expect(model.run("totals.set", {})).toMatchObject({
            ok: false,
            error: { code: "middleware_error", message: "Error: bad" },
        });
    });

    it("refuses a command run from inside another", () => {
        const model = modelOf();
        let inner: unknown;
        model.use((ctx, next) => {
            if (ctx.command === "totals.set")
                inner = model.run("layout.set", { rowLayout: "tabular" });
            return next();
        });
        model.run("totals.set", {});
        expect(inner).toMatchObject({ ok: false, error: { code: "refused" } });
    });
});

describe("events", () => {
    it("tells every listener once per commit, with the state before and after", () => {
        const model = modelOf();
        const events: CommandEvent[] = [];
        const stop = model.subscribe((event) => events.push(event));
        model.run(
            "layout.set",
            { rowLayout: "tabular" },
            { meta: { by: "test" } },
        );
        model.run("layout.set", { rowLayout: "tabular" });
        model.can("layout.set", { rowLayout: "compact" });
        model.run("layout.set", { rowLayout: "bad" } as never);
        expect(events).toHaveLength(1);
        const [event] = events;
        expect(event?.command).toBe("layout.set");
        expect(event?.result).toEqual({ rowLayout: "tabular" });
        expect(event?.meta).toEqual({ by: "test" });
        expect(event?.before.document.rowLayout).toBe("compact");
        expect(event?.after.document.rowLayout).toBe("tabular");
        expect(event?.after.records).toBe(HARVEST);
        stop();
        model.run("layout.set", { rowLayout: "compact" });
        expect(events).toHaveLength(1);
    });

    it("lets a listener run a command", () => {
        const model = modelOf();
        model.subscribe((event) => {
            if (event.command === "layout.set")
                model.run("totals.set", { cols: false });
        });
        model.run("layout.set", { rowLayout: "tabular" });
        expect(model.get("pivot-table-json").totals.cols).toBe(false);
    });
});

describe("batches and dry runs", () => {
    it("runs a batch as one step, one event, each command seeing the previous", () => {
        const model = modelOf();
        const events: CommandEvent[] = [];
        model.subscribe((event) => events.push(event));
        const result = model.run("batch", {
            commands: [
                {
                    command: "value.add",
                    payload: { aggregator: "sum", fields: ["crates"], id: "s" },
                },
                {
                    command: "order.set",
                    payload: {
                        axis: "rows",
                        order: { by: "value", valueId: "s", direction: "desc" },
                    },
                },
                {
                    command: "field.move",
                    payload: { field: "fruit", to: { area: "rows" } },
                },
            ],
        });
        expect(result).toEqual({
            ok: true,
            value: {
                results: [
                    { valueId: "s" },
                    { axis: "rows" },
                    { field: "fruit" },
                ],
            },
        });
        expect(events).toHaveLength(1);
        expect(events[0]?.commands).toHaveLength(3);
        expect(model.get("visible-rows")[0]?.key).toEqual(["apple"]);
    });

    it("leaves nothing behind when a later command fails, with its path", () => {
        const model = modelOf();
        const before = model.get("pivot-table-json");
        const result = model.run("batch", {
            commands: [
                {
                    command: "field.move",
                    payload: { field: "fruit", to: { area: "rows" } },
                },
                { command: "group.toggle", payload: { axis: "rows", key: [] } },
            ],
        });
        expect(result).toMatchObject({ ok: false, error: { code: "refused" } });
        expect(model.get("pivot-table-json")).toBe(before);
        expect(
            model.run("batch", {
                commands: [
                    {
                        command: "field.move",
                        payload: { field: 3, to: { area: "rows" } },
                    },
                ],
            }),
        ).toMatchObject({
            ok: false,
            error: { code: "invalid_payload", path: "/commands/0/field" },
        });
    });

    it("puts a refused inner command's error under its /commands/<i> path", () => {
        const model = modelOf();
        expect(
            model.run("batch", {
                commands: [
                    {
                        command: "field.move",
                        payload: { field: "fruit", to: { area: "rows" } },
                    },
                    { command: "value.remove", payload: { valueId: "nope" } },
                ],
            }),
        ).toMatchObject({
            ok: false,
            error: { code: "not_found", path: "/commands/1/valueId" },
        });
        expect(
            model.run("batch", {
                commands: [
                    {
                        command: "batch",
                        payload: {
                            commands: [
                                {
                                    command: "group.toggle",
                                    payload: { axis: "rows", key: [] },
                                },
                            ],
                        },
                    },
                ],
            }),
        ).toMatchObject({
            ok: false,
            error: { code: "refused", path: "/commands/0/commands/0/key" },
        });
        // outside a batch the path stays the command's own
        expect(model.run("value.remove", { valueId: "nope" })).toMatchObject({
            ok: false,
            error: { path: "/valueId" },
        });
    });

    it("check says what would happen and changes nothing", () => {
        const model = modelOf();
        const before = model.get("pivot-table-json");
        expect(
            model.check("value.add", { aggregator: "count", fields: [] }),
        ).toMatchObject({ ok: true });
        expect(
            model.check("group.toggle", { axis: "rows", key: [] }),
        ).toMatchObject({
            ok: false,
            error: { code: "refused" },
        });
        expect(model.get("pivot-table-json")).toBe(before);
    });
});
