import { enableAutoUnmount } from "@vue/test-utils";
import { afterEach } from "vitest";

// every wrapper mounted by a test unmounts after it, as Testing Library's cleanup does
enableAutoUnmount(afterEach);
afterEach(() => {
    // a test file in the node environment (server rendering) has no document
    if (typeof document !== "undefined") document.body.innerHTML = "";
});
