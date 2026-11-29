<script setup lang="ts">
import { type AreaName, PivotTable } from "@fragiola/pivot-table-vue";
import { DropIndicator } from "@fragiola/pivot-table-vue/drag-and-drop";
import { GripVertical } from "@lucide/vue";
import { AREA_LABELS, fieldLabel } from "../_kit/fields";
import AxisOrder from "./axis-order.vue";
import { placeDropLine } from "./drop-line";
import FilterMenu from "./filter-menu.vue";
import * as styles from "./styles";
import ValueControls from "./value-controls.vue";

// An area of the field list: its heading (and its axis' order), its element (a named group of
// fields), its items, and the line where a drag would drop.
defineProps<{ area: AreaName }>();
</script>

<template>
    <section :aria-labelledby="`full-ui-${area}`" :class="styles.areaPanel">
        <div :class="styles.areaHeading">
            <h3 :id="`full-ui-${area}`" :class="styles.areaTitle">{{ AREA_LABELS[area] }}</h3>
            <AxisOrder v-if="area === 'rows' || area === 'cols'" :axis="area" />
        </div>
        <PivotTable.Area :area="area" :aria-label="AREA_LABELS[area]" :class="styles.area">
            <template #render="{ props, children }">
                <fieldset v-bind="props">
                    <component :is="children" />
                    <DropIndicator :class="styles.dropLine">
                        <template #render="{ props: line, state }">
                            <div v-bind="line" :ref="(element) => placeDropLine(element as HTMLElement | null, state.index)" />
                        </template>
                    </DropIndicator>
                </fieldset>
            </template>
            <template #default="{ item }">
                <PivotTable.Value v-if="area === 'values'" :value-id="item" :class="styles.value">
                    <ValueControls :value-id="item" />
                </PivotTable.Value>
                <PivotTable.Field v-else :field="item" aria-describedby="full-ui-help" :class="styles.field">
                    <GripVertical aria-hidden="true" :class="styles.grip" />
                    {{ fieldLabel(item) }}
                    <FilterMenu :field="item" />
                </PivotTable.Field>
            </template>
        </PivotTable.Area>
    </section>
</template>
