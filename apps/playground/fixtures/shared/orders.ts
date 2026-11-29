// The fixtures' records: orders of a few shops, generated from a seed (the same every run).

/** One order. */
export interface Order {
    readonly shop: string;
    readonly team: string;
    readonly kind: string;
    readonly year: number;
    readonly month: number;
    readonly amount: number;
}

const SHOPS = ["Alder", "Birch", "Cedar"];
const TEAMS = ["red", "green", "blue", "gold"];
const KINDS = ["box", "crate", "bag"];

/** `count` orders, the same for the same seed. */
export function orders(count: number, seed = 1): Order[] {
    let state = seed;
    const next = () => {
        state = (state * 1103515245 + 12345) % 2147483648;
        return state / 2147483648;
    };
    const pick = (items: readonly string[]) =>
        items[Math.floor(next() * items.length)] ?? "";
    return Array.from({ length: count }, () => ({
        shop: pick(SHOPS),
        team: pick(TEAMS),
        kind: pick(KINDS),
        year: 2024 + Math.floor(next() * 2),
        month: 1 + Math.floor(next() * 12),
        amount: 1 + Math.floor(next() * 99),
    }));
}
