// The composables of the controls (a filter menu, a value's aggregator and fields, an order button)
// on the app's own elements, the root's controlled and uncontrolled props mapped onto commands
// (`v-model:config` with `document.set`, `records` with `records.set`), the announcements, and the
// refs: packages/react's hooks tests in Vue.
import { fireEvent } from "@testing-library/dom";
import { mount } from "@vue/test-utils";
import { describe, expect, it, vi } from "vitest";
import { h, shallowRef } from "vue";
import {
    type Announcement,
    createPivotTableRef,
    PivotTable,
    type PivotTableDocument,
    type PivotTableRef,
    useField,
    useFieldFilter,
    useOrderControl,
    usePivotTable,
    usePivotTableRef,
    useValueControls,
} from "../src/index";
import {
    App,
    at,
    bodyText,
    DOCUMENT,
    LOANS,
    modelOf,
    mountApp,
    view,
} from "./pivot-table";
import { flush } from "./render-counter";

const byText = (text: string) =>
    [...document.querySelectorAll("button, label")].find(
        (element) => element.textContent?.trim() === text,
    ) as HTMLElement;
const labelled = (label: string) =>
    document.querySelector(`[aria-label="${label}"]`) as HTMLElement;
const boxes = () => [
    ...document.querySelectorAll<HTMLInputElement>('input[type="checkbox"]'),
];

const Menu = view(
    "Menu",
    `<div>
        <input aria-label="Search" :value="state.search" @input="setSearch($event.target.value)" />
        <output aria-label="Filtered">{{ String(state.filtered) }}</output>
        <label v-for="each in state.values" :key="String(each.value)">
            <input type="checkbox" :checked="each.included" :data-value="each.value" @change="toggle(each.value)" />
            <span>{{ each.value }} ({{ each.count }})</span>
            <button type="button" @click="only(each.value)">only {{ each.value }}</button>
        </label>
        <button type="button" @click="clear">All</button>
    </div>`,
    { setup: () => useFieldFilter("genre") },
);

const Controls = view<{ valueId: string }>(
    "Controls",
    `<div v-if="state.value">
        <select aria-label="Aggregator" :value="state.value.aggregator" @change="setAggregator($event.target.value)">
            <option v-for="each in state.aggregators" :key="each.id">{{ each.id }}</option>
        </select>
        <select v-if="state.aggregator?.inputs === 1" aria-label="Field" :value="state.value.fields[0]"
            @change="setFields([$event.target.value])">
            <option v-for="each in state.fields" :key="each.name">{{ each.name }}</option>
        </select>
        <button type="button" @click="remove">Remove</button>
    </div>`,
    {
        props: ["valueId"],
        setup: (props) => useValueControls(() => props.valueId),
    },
);

const Sort = view<{ valueId?: string }>(
    "Sort",
    `<button type="button" :aria-pressed="state.active" @click="toggle">{{ label }} {{ state.direction ?? "" }}</button>`,
    {
        props: ["valueId", "label"],
        setup: (props) =>
            useOrderControl("rows", () => ({ valueId: props.valueId })),
    },
);

/** The engine `Chip` saw. */
let engine: unknown;
const Chip = view(
    "Chip",
    `<span v-bind="props">{{ state.field }} in {{ state.area }}{{ state.filtered ? " filtered" : "" }}</span>`,
    {
        setup: () => {
            engine = usePivotTable().engine;
            return useField("genre");
        },
    },
);

/** An app's selection of the composables, beside the table in the root. */
const WithControls = view(
    "WithControls",
    `<App :model="model">
        <Menu v-if="show === 'menu'" />
        <Controls v-if="show === 'controls'" value-id="n" />
        <template v-if="show === 'sort'">
            <Sort label="key" />
            <Sort label="value" value-id="n" />
        </template>
    </App>`,
    { props: ["model", "show"], components: { App, Menu, Controls, Sort } },
);

const select = async (label: string, value: string) => {
    const element = labelled(label) as HTMLSelectElement;
    element.value = value;
    fireEvent.change(element);
    await flush();
};

describe("useFieldFilter", () => {
    it("lists the values with their counts, toggles one, keeps one only, searches and clears", async () => {
        const model = modelOf();
        await mountApp({ model, show: "menu" }, { component: WithControls });
        expect(
            boxes().map((box) => box.nextElementSibling?.textContent),
        ).toEqual(["comics (3)", "poetry (3)", "science (4)", "travel (4)"]);
        fireEvent.click(
            boxes().find((box) => box.dataset.value === "poetry") as Element,
        );
        await flush();
        expect(model.get("pivot-table-json").filters).toEqual({
            genre: { exclude: ["poetry"] },
        });
        expect(labelled("Filtered").textContent).toBe("true");
        expect(
            boxes().find((box) => box.dataset.value === "poetry")?.checked,
        ).toBe(false);
        // the table follows: Dockside has no poetry row any more
        expect(bodyText().map((row) => row[0])).not.toContain("poetry");
        fireEvent.click(byText("only travel"));
        await flush();
        expect(model.get("pivot-table-json").filters).toEqual({
            genre: { include: ["travel"] },
        });
        const search = labelled("Search") as HTMLInputElement;
        search.value = "CI";
        fireEvent.input(search);
        await flush();
        expect(boxes()).toHaveLength(1);
        fireEvent.click(byText("All"));
        await flush();
        expect(model.get("pivot-table-json").filters).toEqual({});
        expect(labelled("Filtered").textContent).toBe("false");
    });
});

describe("useValueControls", () => {
    it("picks the aggregator and its fields, and removes the value", async () => {
        const model = modelOf();
        await mountApp(
            { model, show: "controls" },
            { component: WithControls },
        );
        expect(at(1, 1)?.textContent).toBe("13");
        await select("Aggregator", "max");
        expect(at(1, 1)?.textContent).toBe("9");
        await select("Field", "year");
        expect(model.get("pivot-table-json").values[0]?.fields).toEqual([
            "year",
        ]);
        await select("Aggregator", "count");
        expect(labelled("Field")).toBe(null);
        expect(at(1, 1)?.textContent).toBe("2");
        fireEvent.click(byText("Remove"));
        await flush();
        expect(model.get("pivot-table-json").values).toEqual([]);
    });
});

describe("useOrderControl", () => {
    it("orders an axis by key or by a value's totals, toggling the direction", async () => {
        const model = modelOf({ rows: ["branch"] });
        await mountApp({ model, show: "sort" }, { component: WithControls });
        const branches = () => bodyText().map((row) => row[0]);
        const click = async (text: string) => {
            fireEvent.click(byText(text));
            await flush();
        };
        expect(branches()).toEqual([
            "Dockside",
            "Hillcrest",
            "Millbrook",
            "Total",
        ]);
        expect(byText("key asc").getAttribute("aria-pressed")).toBe("true");
        await click("value");
        expect(branches()).toEqual([
            "Dockside",
            "Millbrook",
            "Hillcrest",
            "Total",
        ]);
        await click("value asc");
        expect(branches()).toEqual([
            "Hillcrest",
            "Millbrook",
            "Dockside",
            "Total",
        ]);
        await click("key");
        expect(model.get("pivot-table-json").order.rows).toEqual({
            by: "key",
            direction: "asc",
        });
        await click("key asc");
        expect(branches()).toEqual([
            "Millbrook",
            "Hillcrest",
            "Dockside",
            "Total",
        ]);
    });
});

describe("useField and usePivotTable", () => {
    it("wire a field on the app's own element, and give the model and the engine", async () => {
        const model = modelOf();
        mount(() => h(PivotTable.Root, { model }, () => h(Chip)), {
            attachTo: document.body,
        });
        await flush();
        const chip = document.querySelector(
            '[data-field="genre"]',
        ) as HTMLElement;
        expect(chip.dataset.pivotTablePart).toBe("field");
        expect(chip.textContent).toBe("genre in rows");
        model.run("filter.only", { field: "genre", value: "poetry" });
        await flush();
        expect(chip.textContent).toBe("genre in rows filtered");
        expect(chip.hasAttribute("data-filtered")).toBe(true);
        expect((engine as { adapter: { model: unknown } }).adapter.model).toBe(
            model,
        );
    });
});

describe("the root's own model", () => {
    it("is made from default-config and records, and takes new records with records.set", async () => {
        const records = shallowRef<readonly object[]>(LOANS);
        mount(
            () => h(App, { defaultConfig: DOCUMENT, records: records.value }),
            { attachTo: document.body },
        );
        await flush();
        expect(bodyText().at(-1)).toEqual(["Total", "41", "45", "86"]);
        records.value = LOANS.slice(0, 2);
        await flush();
        expect(bodyText().at(-1)).toEqual(["Total", "4", "6", "10"]);
    });

    it("is controlled by v-model:config: every change goes to update:config, the app's document is applied", async () => {
        const changes: PivotTableDocument[] = [];
        const table = createPivotTableRef();
        const config = shallowRef<object>(DOCUMENT);
        mount(
            () =>
                h(App, {
                    config: config.value,
                    records: LOANS,
                    pivotTableRef: table,
                    "onUpdate:config": (next: PivotTableDocument) => {
                        changes.push(next);
                        config.value = next;
                    },
                }),
            { attachTo: document.body },
        );
        await flush();
        const model = table.current?.model;
        if (!model) throw new Error("the ref is attached");
        config.value = { ...DOCUMENT, rows: ["genre"] };
        await flush();
        expect(model.get("pivot-table-json").rows).toEqual(["genre"]);
        // the app's own change is not echoed back
        expect(changes).toEqual([]);
        model.run("layout.set", { rowLayout: "tabular" });
        await flush();
        expect(changes.map((each) => each.rowLayout)).toEqual(["tabular"]);
        expect(model.get("pivot-table-json").rowLayout).toBe("tabular");
        expect(document.querySelector("table")?.getAttribute("role")).toBe(
            "grid",
        );
    });

    it("puts back the app's document when it does not take a change", async () => {
        const table = createPivotTableRef();
        mount(
            () =>
                h(App, {
                    config: DOCUMENT,
                    records: LOANS,
                    pivotTableRef: table,
                }),
            { attachTo: document.body },
        );
        await flush();
        table.current?.model.run("layout.set", { rowLayout: "tabular" });
        await flush();
        expect(table.current?.model.get("pivot-table-json").rowLayout).toBe(
            "compact",
        );
    });
});

describe("announcements and refs", () => {
    it("emits announce with what the engine announces", async () => {
        const heard: Announcement[] = [];
        const model = modelOf();
        await mountApp({
            model,
            onAnnounce: (each: Announcement) => heard.push(each),
        });
        model.run("group.toggle", { axis: "rows", key: ["Hillcrest"] });
        await flush();
        expect(heard).toEqual([
            {
                kind: "group.toggle",
                axis: "rows",
                key: ["Hillcrest"],
                collapsed: true,
            },
        ]);
    });

    it("attaches a ref while the root is mounted, and renders what reads it again", async () => {
        const model = modelOf();
        let table: PivotTableRef | undefined;
        const Host = view(
            "Host",
            `<output>{{ table.current ? "attached" : "none" }}</output>
            <App v-if="show" :model="model" :pivot-table-ref="table" />`,
            {
                props: ["show", "model"],
                components: { App },
                setup: () => {
                    table = usePivotTableRef();
                    return { table };
                },
            },
        );
        const wrapper = await mountApp(
            { show: true, model },
            { component: Host },
        );
        expect(table?.current?.model).toBe(model);
        expect(document.querySelector("output")?.textContent).toBe("attached");
        await wrapper.setProps({ show: false });
        await flush();
        expect(table?.current).toBe(null);
        expect(document.querySelector("output")?.textContent).toBe("none");
    });

    it("throws a part used outside a root", () => {
        const spy = vi.spyOn(console, "warn").mockImplementation(() => {});
        expect(() => mount(PivotTable.Table)).toThrow(/inside PivotTable.Root/);
        spy.mockRestore();
    });
});
