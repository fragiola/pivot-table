// A part's wiring (packages/vue's `useView`, in Angular's terms, after Query Builder's
// `packages/angular/internal/utils/part.ts`): what a part shows, read again on each change of the
// root's store and kept (the same object, so nothing that reads it runs again) while nothing in it
// differs; and the attributes and the structural style it keeps on its element, written by an
// effect, never a host binding: a host binding is part of the app's view, which a change would
// refresh whole.
import {
    computed,
    ElementRef,
    effect,
    inject,
    type Signal,
    untracked,
} from "@angular/core";
import type { PartAttributes } from "@fragiola/pivot-table";
import {
    injectContext,
    type PivotTableContext,
    type PivotTableInstance,
} from "./context";
import { share } from "./equal";

/** An element's attributes, as the core gives them: `undefined` leaves one out. */
export type Attributes = Readonly<Record<string, string | number | undefined>>;

/** A structural inline style (the core's `style-by`), in camelCase: `undefined` leaves one out. */
export type StyleRecord = object;

/** the host element of the directive being created */
export const injectHost = (): HTMLElement => inject(ElementRef).nativeElement;

/**
 * what a part shows: `read` of the instance, read again on each change of the root's store (or of
 * a signal `read` reads: an input) and kept, the same object, while nothing in it differs (a part
 * of it that did not change keeps its identity too: `share`)
 */
export function view<S>(
    context: PivotTableContext,
    read: (instance: PivotTableInstance, last: S | undefined) => S,
): Signal<S> {
    let last: S | undefined;
    return computed(() => {
        const instance = context.instance();
        instance.store.version();
        last = share(last, read(instance, last));
        return last as S;
    });
}

/** whether a boolean part attribute (`data-<name>`) is present */
export const has = (
    attributes: Readonly<Record<string, unknown>> | undefined,
    name: string,
) => attributes?.[`data-${name}`] !== undefined;

/** a part's attributes without the absent ones */
export function present(attributes: PartAttributes | undefined): Attributes {
    const out: Record<string, string | number> = {};
    for (const name in attributes) {
        const value = attributes[name];
        if (value !== undefined) out[name] = value;
    }
    return out;
}

/**
 * keeps `attributes` on `element`: sets the ones given, removes the ones no longer given (an
 * attribute the app writes itself under another name is never touched)
 */
export function bindAttributes(
    element: Element,
    attributes: () => Attributes | undefined,
): void {
    let applied: Attributes = {};
    effect(() => {
        const next = attributes() ?? {};
        untracked(() => {
            applied = writeAttributes(element, applied, next);
        });
    });
}

/** writes on `element` what changed from `applied` to `next`, and returns `next` */
export function writeAttributes(
    element: Element,
    applied: Attributes,
    next: Attributes,
): Attributes {
    for (const name in applied) {
        if (next[name] === undefined) element.removeAttribute(name);
    }
    for (const name in next) {
        const value = next[name];
        if (value !== undefined && value !== applied[name]) {
            element.setAttribute(name, String(value));
        }
    }
    return next;
}

const kebab = (name: string) =>
    name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);

/**
 * keeps the structural style on `element` (sticky, a spacer's size, a draggable's `touch-action`):
 * its properties win over the app's own (written after them), the app's others stay
 */
export function bindStyle(
    element: HTMLElement,
    style: () => StyleRecord | undefined,
): void {
    let applied: StyleRecord = {};
    effect(() => {
        const next = style() ?? {};
        untracked(() => {
            applied = writeStyle(element, applied, next);
        });
    });
}

/**
 * writes on `element` the structural style that changed from `applied` to `next` (but the
 * properties in `skip`: the app's own), and returns `next`
 */
export function writeStyle(
    element: HTMLElement,
    applied: StyleRecord,
    next: StyleRecord,
    skip?: ReadonlySet<string>,
): StyleRecord {
    const before = applied as Readonly<Record<string, string | undefined>>;
    const after = next as Readonly<Record<string, string | undefined>>;
    for (const name in before) {
        if (after[name] === undefined && !skip?.has(name)) {
            element.style.removeProperty(kebab(name));
        }
    }
    for (const name in after) {
        const value = after[name];
        if (value !== undefined && value !== before[name] && !skip?.has(name)) {
            element.style.setProperty(kebab(name), value);
        }
    }
    return next;
}

/** which of `names` (camelCase) `element` already has inline: the app's own */
export function inlineOf(
    element: HTMLElement,
    names: readonly string[],
): Set<string> {
    return new Set(
        names.filter(
            (name) => element.style.getPropertyValue(kebab(name)) !== "",
        ),
    );
}

/** a part's attributes and structural style kept on its host */
export function bindHost(
    host: HTMLElement,
    snapshot: () => HostSnapshot,
): void {
    bindAttributes(host, () => snapshot().attributes);
    bindStyle(host, () => snapshot().style);
}

/** What a part keeps on its host: its attributes and its structural style. */
export interface HostSnapshot {
    readonly attributes: Attributes;
    readonly style?: StyleRecord | undefined;
}

/**
 * a part on its host: what it shows (`read`, as `view` reads it), its attributes and structural
 * style kept on the host; `part` names it in the error outside a root
 */
export function bindPart<S extends HostSnapshot>(
    part: string,
    read: (instance: PivotTableInstance, last: S | undefined) => S,
    host: HTMLElement = injectHost(),
): { readonly context: PivotTableContext; readonly snapshot: Signal<S> } {
    const context = injectContext(part);
    const snapshot = view(context, read);
    bindHost(host, snapshot);
    return { context, snapshot };
}

/**
 * (From Query Builder, `packages/angular/internal/utils/part.ts`.) What `read` returns, or
 * `fallback` while a required input it reads is not set yet: a binding on the part's own element
 * (`[class.collapsed]="row.state().collapsed"`) may read its state before Angular sets its inputs
 * (NG0950); the state is read again once they are.
 */
export function beforeInputs<V>(fallback: V, read: () => V): V {
    try {
        return read();
    } catch (error) {
        if ((error as { code?: unknown } | null)?.code === -950) {
            return fallback;
        }
        throw error;
    }
}
