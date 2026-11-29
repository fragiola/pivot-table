// From Query Builder (fragiola/query-builder, apps/playground/src/app.tsx), same author and licence.
import { applyTheme } from "examples-shared/embed/messages";
import { isThemeName, THEMES, type ThemeName } from "examples-shared/themes";
import {
    Component,
    type ErrorInfo,
    lazy,
    type ReactNode,
    Suspense,
    useMemo,
    useState,
} from "react";
import { type Entry, EXAMPLES, SCENARIOS } from "./shell/catalog";

// The playground: every example of examples/react rendered in place (hot reload, the five themes),
// and the dev-only scenarios. `?example=<slug>` or `?scenario=<id>` opens one, `&theme=` picks the
// theme (applied before the first paint by examples/react/vite.shared.ts).

function readLocation(): { entry: Entry | undefined; theme: ThemeName } {
    const params = new URLSearchParams(location.search);
    const example = params.get("example");
    const scenario = params.get("scenario");
    const theme = params.get("theme");
    return {
        entry:
            (example && EXAMPLES.find((entry) => entry.id === example)) ||
            (scenario && SCENARIOS.find((entry) => entry.id === scenario)) ||
            EXAMPLES[0],
        theme: isThemeName(theme) ? theme : "light",
    };
}

function hrefOf(entry: Entry, theme: ThemeName): string {
    return `?${entry.kind}=${entry.id}&theme=${theme}`;
}

class ErrorBoundary extends Component<
    { children: ReactNode },
    { error: Error | null }
> {
    state = { error: null as Error | null };

    static getDerivedStateFromError(error: Error) {
        return { error };
    }

    componentDidCatch(error: Error, info: ErrorInfo) {
        console.error(error, info.componentStack);
    }

    render() {
        return this.state.error ? (
            <div
                role="alert"
                className="palette-danger m-4 rounded-md bg-palette-soft p-4 text-palette-accent"
            >
                {this.state.error.message}
            </div>
        ) : (
            this.props.children
        );
    }
}

export function App() {
    const [{ entry, theme }, setView] = useState(readLocation);
    const Shown = useMemo(() => (entry ? lazy(entry.load) : null), [entry]);
    const go = (next: Entry | undefined, nextTheme: ThemeName) => {
        if (!next) return;
        history.pushState(null, "", hrefOf(next, nextTheme));
        applyTheme(nextTheme);
        setView({ entry: next, theme: nextTheme });
    };
    return (
        <div className="grid min-h-screen grid-cols-[16rem_minmax(0,1fr)]">
            <nav
                aria-label="Playground"
                className="flex flex-col gap-4 border-e border-palette-line p-4 text-sm"
            >
                <label className="flex flex-col gap-1">
                    <span className="font-medium">Theme</span>
                    <select
                        className="rounded border border-palette-line bg-palette-base p-1"
                        value={theme}
                        onChange={(event) =>
                            go(entry, event.target.value as ThemeName)
                        }
                    >
                        {THEMES.map((each) => (
                            <option key={each.name} value={each.name}>
                                {each.title}
                            </option>
                        ))}
                    </select>
                </label>
                {[
                    ["Examples", EXAMPLES],
                    ["Scenarios", SCENARIOS],
                ].map(([heading, entries]) => (
                    <section
                        key={heading as string}
                        className="flex flex-col gap-1"
                    >
                        <h2 className="font-medium">{heading as string}</h2>
                        <ul className="flex flex-col">
                            {(entries as readonly Entry[]).map((each) => (
                                <li key={each.id}>
                                    <a
                                        href={hrefOf(each, theme)}
                                        aria-current={
                                            each === entry ? "page" : undefined
                                        }
                                        className="block rounded px-2 py-1 hover:bg-palette-soft aria-[current=page]:bg-palette-soft aria-[current=page]:font-medium"
                                        onClick={(event) => {
                                            event.preventDefault();
                                            go(each, theme);
                                        }}
                                    >
                                        {each.title}
                                    </a>
                                </li>
                            ))}
                        </ul>
                    </section>
                ))}
            </nav>
            <main
                data-testid="stage"
                className="palette-surface min-w-0 bg-palette-base text-palette-contrast"
            >
                {entry && Shown ? (
                    <ErrorBoundary key={entry.id}>
                        <h1 className="sr-only">{entry.title}</h1>
                        <Suspense fallback={null}>
                            <Shown />
                        </Suspense>
                    </ErrorBoundary>
                ) : null}
            </main>
        </div>
    );
}
