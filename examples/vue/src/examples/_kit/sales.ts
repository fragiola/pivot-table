// The examples' data: a made-up company's sales, generated from a seed, so every run (and every
// framework's examples) shows the same numbers. Plain records, as an app's API would return them:
// the pivot table groups them, the examples never pre-aggregate. Copy it to try the examples on
// data of the same shape.

/** One order line: where, what, when, how many, for how much. */
export interface Sale {
    readonly region: string;
    readonly country: string;
    readonly category: string;
    readonly product: string;
    readonly year: number;
    /** 1 to 4 */
    readonly quarter: number;
    /** 1 to 12 */
    readonly month: number;
    /** the order day, `YYYY-MM-DD` (the derived-fields example reads its parts) */
    readonly date: string;
    /** the sales channel; `null` when the order did not say (the missing bucket) */
    readonly channel: string | null;
    readonly units: number;
    /** in US dollars, cents included */
    readonly revenue: number;
}

/** The regions and their countries. */
export const REGIONS: Readonly<Record<string, readonly string[]>> = {
    North: ["Norway", "Sweden", "Finland"],
    South: ["Brazil", "Chile"],
    East: ["Japan", "Korea", "Vietnam"],
    West: ["Portugal", "Spain"],
};

/** The products by category, with a list price. */
export const PRODUCTS: Readonly<
    Record<string, readonly { name: string; price: number }[]>
> = {
    Furniture: [
        { name: "Desk", price: 320 },
        { name: "Chair", price: 140 },
        { name: "Shelf", price: 90 },
    ],
    Office: [
        { name: "Notebook", price: 6 },
        { name: "Pen", price: 2.5 },
        { name: "Stapler", price: 14 },
    ],
    Tech: [
        { name: "Laptop", price: 1150 },
        { name: "Monitor", price: 260 },
        { name: "Headset", price: 75 },
    ],
};

/** The sales channels; a record may have none. */
export const CHANNELS: readonly string[] = ["Online", "Retail", "Partner"];

/** The years the data covers. */
export const YEARS: readonly number[] = [2023, 2024, 2025];

/** A small, seeded pseudo-random generator (mulberry32): the same seed, the same numbers. */
export function seeded(seed: number): () => number {
    let state = seed >>> 0;
    return () => {
        state = (state + 0x6d2b79f5) >>> 0;
        let t = state;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

const pick = <T>(random: () => number, items: readonly T[]): T =>
    items[Math.floor(random() * items.length)] as T;

const pad = (n: number) => String(n).padStart(2, "0");

/** `count` sales, the same ones for the same seed. */
export function generateSales(count: number, seed = 7): Sale[] {
    const random = seeded(seed);
    const regions = Object.keys(REGIONS);
    const categories = Object.keys(PRODUCTS);
    const sales: Sale[] = [];
    for (let i = 0; i < count; i++) {
        const region = pick(random, regions);
        const category = pick(random, categories);
        const product = pick(random, PRODUCTS[category] ?? []);
        const year = pick(random, YEARS);
        const month = 1 + Math.floor(random() * 12);
        const day = 1 + Math.floor(random() * 28);
        const units = 1 + Math.floor(random() ** 2 * 40);
        // a discount of up to 20% on the list price
        const revenue =
            Math.round(units * product.price * (0.8 + random() * 0.2) * 100) /
            100;
        sales.push({
            region,
            country: pick(random, REGIONS[region] ?? []),
            category,
            product: product.name,
            year,
            quarter: Math.ceil(month / 3),
            month,
            date: `${year}-${pad(month)}-${pad(day)}`,
            channel: random() < 0.06 ? null : pick(random, CHANNELS),
            units,
            revenue,
        });
    }
    return sales;
}

/** The examples' default data set: 1,200 sales. */
export const SALES: readonly Sale[] = generateSales(1200);
