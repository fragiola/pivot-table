// `@fragiola/pivot-table/derive` (D11): pure functions that make `derive` functions for the fields
// config (`fields: [{ name: "decade", derive: bin("year", 10) }]`), kept off the root. No model
// needed; types are all they take from the root.
export { bin } from "./bin";
export { type DatePart, type DatePartOptions, datePart } from "./date-part";
