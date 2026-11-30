import { PivotTableArea } from "./directives/area.directive";
import { PivotTableAreaItem } from "./directives/area-item.directive";
import { PivotTableAreas } from "./directives/areas.directive";
import { PivotTableBody } from "./directives/body.directive";
import { PivotTableCell } from "./directives/cell.directive";
import { PivotTableCols } from "./directives/cols.directive";
import { PivotTableCorner } from "./directives/corner.directive";
import { PivotTableField } from "./directives/field.directive";
import { PivotTableGroupToggle } from "./directives/group-toggle.directive";
import { PivotTableHead } from "./directives/head.directive";
import { PivotTableHeaderCell } from "./directives/header-cell.directive";
import { PivotTableRoot } from "./directives/root.directive";
import { PivotTableRow } from "./directives/row.directive";
import { PivotTableRowCell } from "./directives/row-cell.directive";
import { PivotTableRows } from "./directives/rows.directive";
import { PivotTableTable } from "./directives/table.directive";
import { PivotTableValue } from "./directives/value.directive";

/**
 * Every directive of the pivot table, for a component's `imports` (`imports: [PIVOT_TABLE]`): the
 * parts (`pivotTableRoot`, `pivotTableAreas`, `pivotTableArea` with its `*pivotTableAreaItem`,
 * `pivotTableField`, `pivotTableValue`, `pivotTableTable`, `pivotTableHead`, `*pivotTableCols`,
 * `pivotTableBody`, `*pivotTableRows`, `pivotTableRow` with its `*pivotTableRowCell`,
 * `pivotTableCorner`, `pivotTableHeaderCell`, `pivotTableCell`) and the collapse toggle
 * (`pivotTableGroupToggle`). `*pivotTableDropIndicator` and `*pivotTableDragPreview` come from
 * `@fragiola/pivot-table-angular/drag-and-drop`.
 */
export const PIVOT_TABLE = [
    PivotTableRoot,
    PivotTableAreas,
    PivotTableArea,
    PivotTableAreaItem,
    PivotTableField,
    PivotTableValue,
    PivotTableTable,
    PivotTableHead,
    PivotTableCols,
    PivotTableBody,
    PivotTableRows,
    PivotTableRow,
    PivotTableRowCell,
    PivotTableCorner,
    PivotTableHeaderCell,
    PivotTableCell,
    PivotTableGroupToggle,
] as const;
