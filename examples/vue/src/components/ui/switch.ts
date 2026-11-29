// Vue port of the Fragiola UI switch (examples/react/src/components/ui/switch.tsx): the same parts,
// `data-slot`s, classes and palette roles (the `choice` family's `track` and `thumb`), over Reka
// UI's Switch.
//
// What differs from the React one, and why:
//   - Fragiola Primitives marks the state with `data-checked`/`data-unchecked`; Reka UI with
//     `data-state`. The parts add those attributes, so the `choice` classes are the React ones.
//   - `checked` is a prop, as React's; a change is `@checked-change="(checked) => …"` (React's
//     `onCheckedChange`), and `v-model:checked` binds it.
//   - Inside a `Field.Root` / `Field.ChoiceRoot` the switch takes the field's id (unless given
//     one), so `Field.Label` names it.

import {
    SwitchRoot as SwitchRootPrimitive,
    SwitchThumb as SwitchThumbPrimitive,
} from "reka-ui";
import { defineComponent, h, mergeProps } from "vue";
import { choice } from "#/components/families/choice";
import { useFieldControlId } from "#/components/ui/field";
import { cn } from "#/lib/cn";

const SwitchRoot = defineComponent({
    name: "SwitchRoot",
    inheritAttrs: false,
    props: {
        checked: { type: Boolean, default: false },
        disabled: { type: Boolean, default: false },
    },
    emits: {
        checkedChange: (_checked: boolean) => true,
        "update:checked": (_checked: boolean) => true,
    },
    setup(props, { attrs, slots, emit }) {
        const id = useFieldControlId();
        return () => {
            const { class: className, ...rest } = attrs;
            return h(
                SwitchRootPrimitive,
                // the consumer's listeners merged with the switch's own, never replaced
                mergeProps({ id }, rest, {
                    "data-slot": "switch",
                    modelValue: props.checked,
                    disabled: props.disabled,
                    "data-checked": props.checked ? "" : undefined,
                    "data-unchecked": props.checked ? undefined : "",
                    "data-disabled": props.disabled ? "" : undefined,
                    "onUpdate:modelValue": (value: unknown) => {
                        emit("update:checked", value === true);
                        emit("checkedChange", value === true);
                    },
                    class: cn(choice.track(), className as string),
                }),
                slots,
            );
        };
    },
});

const SwitchThumb = defineComponent({
    name: "SwitchThumb",
    inheritAttrs: false,
    setup(_, { attrs }) {
        return () =>
            h(SwitchThumbPrimitive, {
                "data-slot": "switch-thumb",
                ...attrs,
                class: cn(choice.thumb(), attrs.class as string),
            });
    },
});

export const Switch = {
    Root: SwitchRoot,
    Thumb: SwitchThumb,
};
