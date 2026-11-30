<script setup lang="ts">
import { Calendar, GripVertical, Hash, Type } from "@lucide/vue";
import { computed } from "vue";
import { fieldKind, fieldLabel } from "../_kit/fields";
import * as styles from "./styles";

// A field's chip: its grip, its kind (a number, a text, a date), its label. The field in its zone
// and the chip following the pointer show the same.
const props = defineProps<{ field: string }>();
const KIND_ICONS = { number: Hash, text: Type, date: Calendar };
const kind = computed(() => KIND_ICONS[fieldKind(props.field)]);
</script>

<template>
    <GripVertical aria-hidden="true" :class="styles.grip" />
    <component :is="kind" aria-hidden="true" :class="styles.kind" />
    <span :class="styles.label">{{ fieldLabel(field) }}</span>
</template>
