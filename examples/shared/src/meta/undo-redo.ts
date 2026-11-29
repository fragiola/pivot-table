import type { ExampleMeta } from "../meta-types";

export default {
    title: "Undo and redo",
    description:
        "An undo history over the command bus, as copyable app code: each change of the configuration is a step, put back with document.set; the controls follow the model.",
    category: "data",
    order: 5,
    features: [
        "model.subscribe",
        "CommandEvent",
        "document.set",
        "useSyncExternalStore",
        "app policy",
    ],
    docs: "/docs/guides/persistence-and-undo",
} satisfies ExampleMeta;
