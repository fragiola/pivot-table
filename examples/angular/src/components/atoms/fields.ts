// From Query Builder (fragiola/query-builder, examples/angular/src/components/atoms/fields.ts), itself from
// Calendar (fragiola/calendar, examples/angular/src/components/atoms/fields.ts), same author and licence.
// Angular port of the Fragiola UI input atom (examples/react/src/components/atoms/fields/input.tsx):
// the same classes and palette roles (the `field` family) on a native `<input>`. Inside a
// `[kitField]` it takes the field's id (the label's `for`) unless given one; `[(value)]` binds its
// text. `Textarea` is the multiline control (React's `textarea.tsx`: the same classes,
// `min-h-control` added). The examples use no numeric field.
//
//     <input kitInput [(value)]="title" placeholder="New event" />

import { computed, Directive, input, model } from "@angular/core";
import { field } from "#/components/families/field";
import { injectFieldControlId } from "#/components/ui/field";
import { cn } from "#/lib/cn";

@Directive({
    selector: "input[kitInput]",
    exportAs: "kitInput",
    host: {
        "data-slot": "input",
        "[attr.id]": "id() ?? controlId",
        "[value]": "value()",
        "(input)": "value.set($any($event.target).value)",
        "[class]": "classes()",
    },
})
export class Input {
    readonly value = model("");
    readonly id = input<string>();
    readonly class = input<string>();
    protected readonly controlId = injectFieldControlId();
    protected readonly classes = computed(() =>
        cn(field.control(), this.class()),
    );
}

/**
 * The bare multiline control (examples/react/src/components/atoms/fields/textarea.tsx): no box of
 * its own, `rows` for its height; inside a `[kitField]` it takes the field's id. `[(value)]` binds
 * its text.
 */
@Directive({
    selector: "textarea[kitTextarea]",
    exportAs: "kitTextarea",
    host: {
        "data-slot": "textarea",
        "[attr.id]": "id() ?? controlId",
        "[value]": "value()",
        "(input)": "value.set($any($event.target).value)",
        "[class]": "classes()",
    },
})
export class Textarea {
    readonly value = model("");
    readonly id = input<string>();
    readonly class = input<string>();
    protected readonly controlId = injectFieldControlId();
    protected readonly classes = computed(() =>
        cn(field.control(), "min-h-control", this.class()),
    );
}
