// From Query Builder (fragiola/query-builder, examples/angular/src/components/ui/switch.ts), same author
// and licence.
// Angular port of the Fragiola UI switch (examples/react/src/components/ui/switch.tsx): the same
// parts, `data-slot`s, classes and palette roles (the `choice` family's `track` and `thumb`), on a
// native `<button role="switch">` (Space and Enter toggle it, as a button's click), with Fragiola
// Primitives' state attributes (`data-checked` / `data-unchecked`), so the `choice` classes are the
// React ones.
//
// What differs from the React one, and why:
//   - `checked` / `onCheckedChange` are `[(checked)]` (`[checked]` + `(checkedChange)`, the new
//     state only).
//   - The thumb is a `<span>` inside the button (a button holds phrasing content only).
//   - Inside a `[kitFieldChoice]` it takes the field's control id unless given one, so the field's
//     label names it (as the checkbox does).
//
//     <button kitSwitch [(checked)]="on" aria-label="Active"><span kitSwitchThumb></span></button>

import {
    booleanAttribute,
    computed,
    Directive,
    input,
    model,
} from "@angular/core";
import { choice } from "#/components/families/choice";
import { injectFieldControlId } from "#/components/ui/field";
import { cn } from "#/lib/cn";

@Directive({
    selector: "button[kitSwitch]",
    exportAs: "kitSwitch",
    host: {
        type: "button",
        role: "switch",
        "data-slot": "switch",
        "[attr.id]": "id() ?? controlId",
        "[attr.aria-checked]": "checked()",
        "[attr.data-checked]": "checked() ? '' : null",
        "[attr.data-unchecked]": "checked() ? null : ''",
        "[attr.data-disabled]": "disabled() ? '' : null",
        "[disabled]": "disabled()",
        "[class]": "classes()",
        "(click)": "toggle()",
    },
})
export class Switch {
    readonly checked = model(false);
    readonly disabled = input(false, { transform: booleanAttribute });
    readonly id = input<string>();
    readonly class = input<string>();
    protected readonly controlId = injectFieldControlId();
    protected readonly classes = computed(() =>
        cn(choice.track(), this.class()),
    );

    protected toggle() {
        if (!this.disabled()) this.checked.set(!this.checked());
    }
}

@Directive({
    selector: "[kitSwitchThumb]",
    host: { "data-slot": "switch-thumb", "[class]": "classes()" },
})
export class SwitchThumb {
    readonly class = input<string>();
    protected readonly classes = computed(() =>
        cn(choice.thumb(), this.class()),
    );
}

/** Both parts of a switch, for a component's `imports`. */
export const SWITCH = [Switch, SwitchThumb] as const;
