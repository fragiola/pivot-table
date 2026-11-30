// The app's words and digits: Arabic labels for the data's keys, and `Intl.NumberFormat` in an
// Arabic locale.
import type { Scalar } from "@fragiola/pivot-table-angular";

export const LOCALE = "ar-EG";

/** The app's words for the data's keys. */
const WORDS: Readonly<Record<string, string>> = {
    North: "الشمال",
    South: "الجنوب",
    East: "الشرق",
    West: "الغرب",
    Furniture: "الأثاث",
    Office: "المكتب",
    Tech: "التقنية",
};

/** A key's label in Arabic: a word, or a number (a year) in Arabic digits, without grouping. */
export function arabic(value: Scalar): string {
    if (typeof value === "number") {
        return new Intl.NumberFormat(LOCALE, { useGrouping: false }).format(
            value,
        );
    }
    return WORDS[String(value)] ?? String(value);
}
