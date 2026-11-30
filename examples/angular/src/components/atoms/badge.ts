// From Query Builder (fragiola/query-builder, examples/angular/src/components/atoms/badge.ts), same author
// and licence.
// Angular port of the Fragiola UI badge (examples/react/src/components/atoms/badge/index.tsx): the
// same `data-slot`, classes and variants (a fill strategy, never a colour: the tone is a palette
// class from outside, `class="palette-danger"`), on the app's own `<span>`.
//
//     <span kitBadge variant="outline">text</span>

import { computed, Directive, input } from "@angular/core";
import { tv, type VariantProps } from "tailwind-variants";
import { cn } from "#/lib/cn";

export const badge = tv({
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

@Directive({
    selector: "[kitBadge]",
    host: { "data-slot": "badge", "[class]": "classes()" },
})
export class Badge {
    readonly variant = input<BadgeVariants["variant"]>();
    readonly class = input<string>();
    protected readonly classes = computed(() =>
        cn(badge({ variant: this.variant() }), this.class()),
    );
}
