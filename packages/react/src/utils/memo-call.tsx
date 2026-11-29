// From Query Builder (fragiola/query-builder, packages/react/src/utils/memo-call.tsx), itself from
// Calendar (fragiola/calendar), same author and licence. A collection part's per-entity call of the
// app's children function, memoized on the function and its argument (the
// identity contract of `../guidelines/components/primitives.md#composition`): it runs again
// when the function or the argument changes, so app state the function closes over is never
// stale. An inline function is a new one on every render of the app's component, which calls every
// child again; a stable one (`useCallback`, a module function) calls only the children added.
import * as React from "react";

interface MemoCallProps<A> {
    render: (arg: A) => React.ReactNode;
    arg: A;
}

/** @internal `render(arg)`, called again only when `render` or `arg` changed */
export const MemoCall = React.memo(function MemoCall<A>(
    props: MemoCallProps<A>,
) {
    return props.render(props.arg);
}) as <A>(props: MemoCallProps<A>) => React.ReactNode;
