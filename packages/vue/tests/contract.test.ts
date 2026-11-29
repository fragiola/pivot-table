// The primitive contract in Vue (`guidelines/components/primitives.md#in-vue-and-angular`): `as` (a
// tag or a component) and the `#render` scoped slot with `{ props, state, children }`, fallthrough
// attributes and composed listeners (the primitive's first), plain `class`/`style` merged under the
// structural style (which wins), a template ref is the part's component (`$el` its element),
// boolean `data-*` present or absent, a part attribute on every element, the roles of D6, and no
// text or class name of the package's own.
import { fireEvent } from "@testing-library/dom";
import { describe, expect, it, vi } from "vitest";
import { defineComponent, h, ref } from "vue";
import { dragAndDrop } from "../src/drag-and-drop";
import { PivotTable, typedPivotTable } from "../src/index";
import { virtualization } from "../src/virtualization";
import { AppRow, at, modelOf, mountApp, parts, view } from "./pivot-table";
import { flush } from "./render-counter";

/** A row whose parts get no content: what the package renders of its own. */
const BareRow = view(
    "BareRow",
    `<PivotTable.Row :row-index="rowIndex" v-slot="{ cell }">
        <PivotTable.Corner v-if="cell.part === 'corner'" />
        <PivotTable.HeaderCell v-else-if="cell.part === 'header-cell'" :cell="cell" />
        <PivotTable.Cell v-else :cell="cell" />
    </PivotTable.Row>`,
    { props: ["rowIndex"] },
);
const BareField = view(
    "BareField",
    `<PivotTable.Area :area="area" v-slot="{ item }">
        <PivotTable.Value v-if="area === 'values'" :value-id="item" />
        <PivotTable.Field v-else :field="item" />
    </PivotTable.Area>`,
    { props: ["area"] },
);
const Bare = view(
    "Bare",
    `<PivotTable.Root :model="model">
        <PivotTable.Areas>
            <BareField area="rows" />
            <BareField area="values" />
        </PivotTable.Areas>
        <PivotTable.Table>
            <PivotTable.Head>
                <PivotTable.Cols v-slot="{ rowIndex }"><BareRow :row-index="rowIndex" /></PivotTable.Cols>
            </PivotTable.Head>
            <PivotTable.Body>
                <PivotTable.Rows v-slot="{ row }"><BareRow :row-index="row.rowIndex" /></PivotTable.Rows>
            </PivotTable.Body>
        </PivotTable.Table>
    </PivotTable.Root>`,
    { props: ["model"], components: { BareRow, BareField } },
);

/** A body whose rows and cells take the attributes a test gives (`row`, `cell`). */
const StyledRow = view(
    "StyledRow",
    `<PivotTable.Row :row-index="rowIndex" :class="rowClass" v-slot="{ cell }">
        <PivotTable.Cell v-if="cell.part === 'cell'" :cell="cell" style="opacity: 0.5" />
    </PivotTable.Row>`,
    { props: ["rowIndex", "rowClass"] },
);

describe("the primitive contract", () => {
    it("puts a part attribute on every element, and no text or class name of its own", async () => {
        const wrapper = await mountApp(
            { model: modelOf() },
            { component: Bare },
        );
        const elements = [...wrapper.element.querySelectorAll("*")];
        expect(elements.length).toBeGreaterThan(40);
        for (const element of [wrapper.element, ...elements]) {
            expect(
                element.getAttribute("data-pivot-table-part"),
                element.outerHTML,
            ).toBeTruthy();
            expect(element.getAttribute("class")).toBe(null);
            expect(element.getAttribute("aria-label")).toBe(null);
        }
        expect(wrapper.element.textContent).toBe("");
    });

    it("gives the roles of D6: a treegrid of rows, row headers, column headers and grid cells", async () => {
        await mountApp({ model: modelOf() });
        expect(parts("table")[0]?.getAttribute("role")).toBe("treegrid");
        expect(parts("head")[0]?.getAttribute("role")).toBe("rowgroup");
        expect(
            parts("row").every((row) => row.getAttribute("role") === "row"),
        ).toBe(true);
        const group = parts("row").find(
            (row) => row.dataset.pivotTablePath === "/0",
        );
        expect(group?.getAttribute("aria-level")).toBe("1");
        expect(group?.getAttribute("aria-expanded")).toBe("true");
        expect(at(0, 1)?.getAttribute("role")).toBe("columnheader");
        expect(at(1, 0)?.getAttribute("role")).toBe("rowheader");
        expect(at(1, 1)?.getAttribute("role")).toBe("gridcell");
        expect(at(1, 1)?.tagName).toBe("TD");
        expect(at(1, 0)?.tagName).toBe("TH");
    });

    it('writes boolean state present or absent, never "false"', async () => {
        const model = modelOf();
        await mountApp({ model });
        model.run("group.toggle", { axis: "rows", key: ["Dockside"] });
        await flush();
        for (const element of document.querySelectorAll("*")) {
            for (const { name, value } of element.attributes) {
                if (name.startsWith("data-"))
                    expect(value, name).not.toBe("false");
            }
        }
        expect(at(1, 0)?.getAttribute("data-collapsed")).toBe("");
        expect(at(1, 0)?.hasAttribute("data-expanded")).toBe(false);
    });

    it("renders `as` a tag or a component, and the `#render` slot with the props, the state and the children", async () => {
        const seen: unknown[] = [];
        const Section = defineComponent({
            name: "AppSection",
            setup:
                (_, { slots }) =>
                () =>
                    h("section", slots.default?.()),
        });
        const Fields = view(
            "Fields",
            `<PivotTable.Area area="rows" :as="Section" v-slot="{ item }">
                <PivotTable.Field :field="item">
                    <template #render="{ props, state, children }">
                        <button type="button" v-bind="props" :data-seen="note(state)"><component :is="children" /></button>
                    </template>
                    {{ item }}
                </PivotTable.Field>
            </PivotTable.Area>`,
            {
                setup: () => ({
                    Section,
                    note: (state: unknown) => {
                        seen.push(state);
                        return "";
                    },
                }),
            },
        );
        await mountApp(
            { model: modelOf() },
            {
                component: view(
                    "Contract",
                    `<PivotTable.Root :model="model" as="article">
                        <PivotTable.Areas as="section"><Fields /></PivotTable.Areas>
                    </PivotTable.Root>`,
                    { props: ["model"], components: { Fields } },
                ),
            },
        );
        expect(parts("root")[0]?.tagName).toBe("ARTICLE");
        expect(parts("areas")[0]?.tagName).toBe("SECTION");
        // the component's root element carries the part's attributes, the items inside it
        expect(parts("area")[0]?.tagName).toBe("SECTION");
        expect(parts("field").map((field) => field.tagName)).toEqual([
            "BUTTON",
            "BUTTON",
        ]);
        expect(
            parts("field").map((field) => field.textContent?.trim()),
        ).toEqual(["branch", "genre"]);
        expect(seen[0]).toEqual({
            field: "branch",
            area: "rows",
            datatype: "string",
            filtered: false,
            dragging: false,
        });
    });

    it("gives a template ref the part's component, its element as `$el`", async () => {
        const wrapper = await mountApp(
            { model: modelOf() },
            {
                component: view(
                    "Refs",
                    `<PivotTable.Root ref="root" :model="model">
                        <PivotTable.Table ref="table">
                            <PivotTable.Body>
                                <PivotTable.Rows v-slot="{ row }"><AppRow :row-index="row.rowIndex" /></PivotTable.Rows>
                            </PivotTable.Body>
                        </PivotTable.Table>
                    </PivotTable.Root>`,
                    {
                        props: ["model"],
                        components: { AppRow },
                        setup: () => ({ root: ref(null), table: ref(null) }),
                    },
                ),
            },
        );
        const vm = wrapper.vm as unknown as Record<string, { $el: unknown }>;
        expect(vm.root?.$el).toBe(parts("root")[0]);
        expect(vm.table?.$el).toBe(parts("table")[0]);
        // the root's own ref attached the engine: the keyboard works through it
        at(1, 1)?.focus();
        await flush();
        expect(at(1, 1)?.getAttribute("data-focused")).toBe("");
    });

    it("forwards other attributes and composes the listeners, the primitive's first", async () => {
        const onKeydown = vi.fn(
            (event: KeyboardEvent) => event.defaultPrevented,
        );
        const onClick = vi.fn();
        await mountApp(
            { model: modelOf(), onKeydown, onClick },
            {
                component: view(
                    "Contract",
                    `<PivotTable.Root :model="model" data-testid="root" @keydown="onKeydown">
                        <PivotTable.Areas>
                            <PivotTable.Area area="rows" id="rows-area" v-slot="{ item }">
                                <PivotTable.Field :field="item" :title="item" @click="onClick" />
                            </PivotTable.Area>
                        </PivotTable.Areas>
                        <PivotTable.Table>
                            <PivotTable.Head>
                                <PivotTable.Cols v-slot="{ rowIndex }"><AppRow :row-index="rowIndex" /></PivotTable.Cols>
                            </PivotTable.Head>
                        </PivotTable.Table>
                    </PivotTable.Root>`,
                    {
                        props: ["model", "onKeydown", "onClick"],
                        components: {
                            AppRow: view(
                                "AppRow",
                                `<PivotTable.Row :row-index="rowIndex" v-slot="{ cell }">
                                    <PivotTable.HeaderCell v-if="cell.part === 'header-cell'" :cell="cell" data-testid="h" />
                                </PivotTable.Row>`,
                                { props: ["rowIndex"] },
                            ),
                        },
                    },
                ),
            },
        );
        expect(parts("root")[0]?.dataset.testid).toBe("root");
        expect(document.getElementById("rows-area")?.dataset.area).toBe("rows");
        fireEvent.click(document.querySelector('[title="genre"]') as Element);
        expect(onClick).toHaveBeenCalledTimes(1);
        const header = at(0, 1) as HTMLElement;
        expect(header.dataset.testid).toBe("h");
        header.focus();
        await flush();
        fireEvent.keyDown(header, { key: "ArrowRight" });
        await flush();
        // the engine took the key on the root before the app's listener heard it
        expect(onKeydown).toHaveReturnedWith(true);
        expect(document.activeElement).toBe(at(0, 2));
    });

    it("merges plain class and style values", async () => {
        const model = modelOf();
        await mountApp(
            { model },
            {
                component: view(
                    "Contract",
                    `<PivotTable.Root :model="model">
                        <PivotTable.Table class="t" :style="{ color: 'red' }">
                            <PivotTable.Body>
                                <PivotTable.Rows v-slot="{ row }">
                                    <StyledRow :row-index="row.rowIndex" :row-class="row.line.kind === 'total' ? 'total' : 'line'" />
                                </PivotTable.Rows>
                            </PivotTable.Body>
                        </PivotTable.Table>
                    </PivotTable.Root>`,
                    { props: ["model"], components: { StyledRow } },
                ),
            },
        );
        expect(parts("table")[0]?.className).toBe("t");
        expect(parts("table")[0]?.style.color).toBe("red");
        const rows = parts("row");
        expect(rows.at(-1)?.className).toBe("total");
        expect(rows[0]?.className).toBe("line");
        expect(at(1, 1)?.style.opacity).toBe("0.5");
    });

    it("sets only structural style, which wins over the app's", async () => {
        const model = modelOf(
            {},
            {
                features: [
                    dragAndDrop(),
                    virtualization({
                        initialViewport: { width: 800, height: 400 },
                    }),
                ],
            },
        );
        await mountApp(
            { model },
            {
                component: view(
                    "Contract",
                    `<PivotTable.Root :model="model">
                        <PivotTable.Areas>
                            <PivotTable.Area area="rows" v-slot="{ item }">
                                <PivotTable.Field :field="item" style="touch-action: auto; color: blue" />
                            </PivotTable.Area>
                        </PivotTable.Areas>
                        <PivotTable.Table>
                            <PivotTable.Head :style="{ position: 'static' }" />
                        </PivotTable.Table>
                    </PivotTable.Root>`,
                    { props: ["model"] },
                ),
            },
        );
        const field = parts("field")[0] as HTMLElement;
        expect(field.style.touchAction).toBe("none");
        expect(field.style.color).toBe("blue");
        expect(parts("head")[0]?.style.position).toBe("sticky");
        // a field is a tab stop of its own with drag and drop
        expect(field.tabIndex).toBe(0);
    });

    it("is a new pivot table for a new model", async () => {
        const wrapper = await mountApp({ model: modelOf() });
        await wrapper.setProps({ model: modelOf({ rows: ["genre"] }) });
        await flush();
        expect(at(1, 0)?.textContent).toBe("comics");
    });

    it("renders the root again for new attributes and slots", async () => {
        const wrapper = await mountApp(
            { model: modelOf(), flag: true },
            {
                component: view(
                    "Dynamic",
                    `<PivotTable.Root :model="model" :class="flag ? 'a' : 'b'">
                        <template v-if="flag" #default><span>A</span></template>
                        <template v-else #default><span>B</span></template>
                    </PivotTable.Root>`,
                    { props: ["model", "flag"] },
                ),
            },
        );
        await wrapper.setProps({ flag: false });
        await flush();
        expect(parts("root")[0]?.className).toBe("b");
        expect(parts("root")[0]?.textContent).toBe("B");
        const classed = await mountApp(
            { model: modelOf(), flag: true },
            {
                component: view(
                    "Classed",
                    `<PivotTable.Root :model="model" :class="flag ? 'a' : 'b'" />`,
                    { props: ["model", "flag"] },
                ),
            },
        );
        await classed.setProps({ flag: false });
        await flush();
        expect(classed.element.className).toBe("b");
    });

    it("gives the same components, typed, through typedPivotTable", () => {
        const typed = typedPivotTable<{
            record: object;
            field: "branch" | "genre";
        }>();
        expect(typed.Root).toBe(PivotTable.Root);
        expect(typed.Cell).toBe(PivotTable.Cell);
    });
});
