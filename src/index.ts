// Types
export type {
  TextSlot,
  ComponentCheck,
  TextVariant,
  SlotCheckResult,
  StressResult,
  GenerateOptions,
  ReportFormat,
  ReportOptions,
} from "./types.js";

// Generator
export {
  generateVariants,
  listVariantTags,
  variantCount,
} from "./generator.js";

// Checker
export type { MeasureTextFn, StressTestOptions } from "./checker.js";
export {
  builtinMeasure,
  checkSlot,
  runStressTest,
  runStressTests,
} from "./checker.js";

// Reporter
export {
  formatReport,
  getFailures,
  summarize,
} from "./reporter.js";
