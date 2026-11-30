// The root entry of @fragiola/pivot-table: the document, the model, its configuration, the
// built-in aggregators, the part attributes, the engine and the feature registry. Features (`/drag-and-drop`, `/virtualization`) and the pure subpaths
// (`/derive`, `/export`, `/aggregators/stats`) live on their own entries and are never imported
// from here.
export { builtInAggregators } from "./aggregators/built-in-aggregators";
export { count, countUnique, listUnique } from "./aggregators/counts";
export {
    type Aggregator,
    type AggregatorContext,
    type AggregatorKind,
    type CellValue,
    defineAggregator,
} from "./aggregators/define-aggregator";
export { first, last, max, min } from "./aggregators/extremes";
export {
    average,
    fractionOfColumn,
    fractionOfRow,
    fractionOfTotal,
    sum,
    sumOverSum,
} from "./aggregators/sums";
export type {
    AreaName,
    AttributesGetMap,
    FlagAttributes,
    MutableAttributes,
    NumberAttributes,
    PartAttributes,
    PartName,
    StructuralPart,
    TextAttributes,
} from "./attributes/part-attributes";
export type {
    GridCell,
    GridPlace,
    GridWindow,
    TableGrid,
} from "./attributes/table-grid";
export type {
    CommandEnvelope,
    CommandError,
    CommandErrorCode,
    CommandMap,
    CommandName,
    CommandResult,
    FieldPlacement,
    PayloadOf,
    ResultOf,
} from "./commands/command-types";
export type {
    AxisView,
    Cell,
    HeaderCell,
    LineKind,
    VisibleLine,
} from "./compute/compute-types";
export { pivotTableSchema } from "./document/pivot-table-schema";
export type {
    AggregatorOptions,
    Axis,
    DefaultTypes,
    Direction,
    FieldName,
    Filter,
    KeyPath,
    Order,
    PivotTableDocument,
    PivotTableDocumentJson,
    PivotTableTypes,
    RowLayout,
    Totals,
    Value,
    ValueJson,
} from "./document/pivot-table-types";
export { PivotTableValidationError } from "./document/pivot-table-validation-error";
export type { Scalar } from "./document/scalar";
export {
    type ValidateOptions,
    validatePivotTable,
} from "./document/validate-pivot-table";
export { PIVOT_TABLE_DOCUMENT_VERSION } from "./document/version";
export type {
    Announcement,
    DropPlace,
    EngineGetMap,
    EngineIsMap,
    EngineRunMap,
    GridPosition,
    StyleRequest,
    ViewKey,
} from "./engine/engine-types";
export {
    createPivotTableEngine,
    type PivotTableEngine,
    type PivotTableEngineOptions,
} from "./engine/pivot-table-engine";
export type { StructuralStyle } from "./engine/structural-style";
export {
    defineFeature,
    type FeatureTypes,
} from "./features/define-feature";
export type {
    AnyFeature,
    EngineKit,
    Feature,
    FeatureEngine,
    FeatureEngineGetOf,
    FeatureRunOf,
    KeyTarget,
} from "./features/feature-types";
export type {
    Datatype,
    FieldArea,
    FieldConfig,
    FieldInfo,
    FieldPlace,
    FieldValue,
    RecordsInput,
    ValueComparator,
} from "./fields/field-types";
export { naturalCompare } from "./fields/natural-compare";
export {
    type CommandEvent,
    createPivotTableModel,
    type Middleware,
    type MiddlewareContext,
    type PivotTableModel,
    type PivotTableOptions,
    type RunOptions,
    veto,
} from "./model/pivot-table-model";
export type {
    JsonSchema,
    JsonValue,
    ValidationIssue,
} from "./schema/json-schema";
export type {
    AggregatorInfo,
    CellPosition,
    CommandSchemas,
    GetMap,
    IsMap,
    PivotTableData,
    ValueScale,
} from "./state/queries";
export type { PivotTableState } from "./state/store";
