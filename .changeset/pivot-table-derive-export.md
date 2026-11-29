---
"@fragiola/pivot-table": minor
---

The pure subpaths: `bin()` and `datePart()` on `@fragiola/pivot-table/derive` (derived fields for the fields config: fixed-width number bins, and date parts in UTC or an IANA time zone through `Intl`), and `toTsv()`, `toCsv()` (RFC 4180, with an optional formula-injection guard) and `toJson()` on `@fragiola/pivot-table/export` (the computed table as text, raw values or the app's `format`), needing no model.
