---
"@fragiola/pivot-table": minor
---

The core model: the pivot table document (v1) with its JSON Schema and `validatePivotTable`, records as objects or header rows, the fields configuration (datatypes, explicit orders and comparators, derived, hidden and area-limited fields), the built-in aggregators and `defineAggregator`, the statistics on `@fragiola/pivot-table/aggregators/stats`, the staged and memoised computation (index, group, aggregate, order, flatten) with subtotals and totals, `createPivotTableModel` with the command bus (every command with JSON Schemas, middleware, events, batches, dry runs, `dispatch`) and the `get`/`is` reads, including drill-down, scales and the table as JSON.
