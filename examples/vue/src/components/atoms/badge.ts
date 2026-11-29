// Vue port of the Fragiola UI badge (examples/react/src/components/atoms/badge/index.tsx): the same
// `data-slot`, classes and variants (a fill strategy, never a colour: the tone is a palette class
// from outside, `class="palette-danger"`).

import { tv, type VariantProps } from "tailwind-variants";
import { defineComponent, h, type PropType } from "vue";
import { cn } from "#/lib/cn";

const badge = tv({
    base: `
        inline-flex items-center rounded-pill border px-2.5 py-0.5
        text-xs font-medium transition-colors
        [&_svg:not([class*='size-'])]:size-icon-xs
    `,
    variants: {
        variant: {
            soft: "bg-palette-soft text-palette-accent border-transparent",
            solid: "bg-palette-base text-palette-contrast border-transparent",
            outline: "bg-transparent text-palette-accent border-palette-line",
        },
    },
    defaultVariants: {
        variant: "soft",
    },
});

type BadgeVariants = VariantProps<typeof badge>;

const Badge = defineComponent({
    name: "AppBadge",
    inheritAttrs: false,
    props: {
        variant: {
            type: String as PropType<BadgeVariants["variant"]>,
            default: undefined,
        },
    },
    setup(props, { attrs, slots }) {
        return () =>
            h(
                "span",
                {
                    "data-slot": "badge",
                    ...attrs,
                    class: cn(
                        badge({ variant: props.variant }),
                        attrs.class as string,
                    ),
                },
                slots.default?.(),
            );
    },
});

export { Badge, badge };
