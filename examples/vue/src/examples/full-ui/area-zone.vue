<script setup lang="ts">
import { type AreaName, PivotTable } from "@fragiola/pivot-table-vue";
import { DropIndicator } from "@fragiola/pivot-table-vue/drag-and-drop";
import { Columns3, List, Rows3, Sigma } from "@lucide/vue";
import { AREA_LABELS } from "../_kit/fields";
import AxisOrder from "./axis-order.vue";
import FieldChip from "./field-chip.vue";
import FilterMenu from "./filter-menu.vue";
import * as styles from "./styles";
import ValueMenu from "./value-menu.vue";

// A zone: the area's element (a named group of fields) is the whole zone, so a drag drops on any
// of it. Its title (and its axis' order), its items or a hint when it has none, and the line where
// a drag would drop (the fields aside have no order: the zone's frame is enough).
defineProps<{ area: AreaName }>();

const ICONS = { unused: List, rows: Rows3, cols: Columns3, values: Sigma };

/** What an empty zone says. */
const HINTS: Record<AreaName, string> = {
    unused: "Drag fields here",
    rows: "Drag fields here",
    cols: "Drag fields here",
    values: "Drop a field to add a value",
};
</script>

<template>
    <PivotTable.Area :area="area" :aria-labelledby="`full-ui-${area}`" :class="styles.zone(area)">
        <template #render="{ props, children, state }">
            <fieldset v-bind="props">
                <div :class="styles.zoneHead">
                    <h3 :id="`full-ui-${area}`" :class="styles.zoneTitle">
                        <component :is="ICONS[area]" aria-hidden="true" />
                        {{ AREA_LABELS[area] }}
                    </h3>
                    <AxisOrder v-if="area === 'rows' || area === 'cols'" :axis="area" />
                </div>
                <div :class="styles.zoneItems(area)">
                    <component :is="children" />
                    <p v-if="state.empty" :class="styles.hint">{{ HINTS[area] }}</p>
                </div>
                <DropIndicator v-if="area !== 'unused' && !state.empty" :class="styles.dropLine" />
            </fieldset>
        </template>
        <template #default="{ item }">
            <PivotTable.Value v-if="area === 'values'" :value-id="item" :class="styles.value">
                <ValueMenu :value-id="item" />
            </PivotTable.Value>
            <PivotTable.Field v-else :field="item" aria-describedby="full-ui-help" :class="styles.field">
                <FieldChip :field="item" />
                <FilterMenu :field="item" />
            </PivotTable.Field>
        </template>
    </PivotTable.Area>
</template>
