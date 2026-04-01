/**
 * Defines a text slot within a component — a named region that holds text
 * and has measurable layout constraints.
 */
export interface TextSlot {
  /** Unique name for this slot, e.g. "label", "subtitle", "badge" */
  name: string;
  /** The base/default text content */
  baseText: string;
  /** Maximum container width in pixels. Overflow beyond this is a failure. */
  maxWidth: number;
  /** Maximum container height in pixels. Overflow beyond this is a failure. */
  maxHeight?: number;
  /** Font size in pixels. Used by Pretext measurement. Default: 14 */
  fontSize?: number;
  /** Font family string passed to Pretext measurement. Default: "system-ui" */
  fontFamily?: string;
  /** Font weight, e.g. 400, 700. Default: 400 */
  fontWeight?: number;
  /** Letter spacing in pixels. Default: 0 */
  letterSpacing?: number;
  /** Whether overflow is allowed via ellipsis (truncation is OK vs overflow is not) */
  allowTruncation?: boolean;
  /** Maximum number of lines before truncation is expected */
  maxLines?: number;
}

/**
 * A complete component definition for stress testing.
 * One ComponentCheck = one logical UI component with one or more text slots.
 */
export interface ComponentCheck {
  /** Unique identifier for this component check */
  id: string;
  /** Human-readable display name, e.g. "Primary Button" */
  label: string;
  /** Description of what this component is / where it appears */
  description?: string;
  /** One or more text slots to stress test */
  slots: TextSlot[];
}

/**
 * A single text variant generated for stress testing.
 */
export interface TextVariant {
  /** Short tag identifying the variant type, e.g. "long", "rtl", "emoji" */
  tag: string;
  /** Human-readable label shown in UI and reports */
  label: string;
  /** The actual text content for this variant */
  text: string;
  /** Which category this variant belongs to */
  category:
    | "length"
    | "script"
    | "unicode"
    | "numeric"
    | "punctuation"
    | "whitespace"
    | "mixed";
}

/**
 * Result of running a single TextVariant through a single TextSlot.
 */
export interface SlotCheckResult {
  /** The slot that was tested */
  slotName: string;
  /** The variant that was applied */
  variant: TextVariant;
  /** Measured text width in pixels (simulated or real) */
  measuredWidth: number;
  /** Measured text height in pixels (simulated or real) */
  measuredHeight: number;
  /** Whether the measured width exceeds slot maxWidth */
  overflows: boolean;
  /** Whether the text would need to wrap beyond maxLines */
  exceedsMaxLines: boolean;
  /** Whether truncation (ellipsis) would be needed */
  truncated: boolean;
  /** Whether this result is considered a pass overall */
  passed: boolean;
  /** Human-readable reason if failed */
  failReason?: string;
}

/**
 * Aggregated result for a single ComponentCheck stress run.
 */
export interface StressResult {
  /** The component that was tested */
  componentId: string;
  componentLabel: string;
  /** Timestamp of when the test ran */
  testedAt: string;
  /** All slot-level results */
  slotResults: SlotCheckResult[];
  /** Count of passing slots */
  passCount: number;
  /** Count of failing slots */
  failCount: number;
  /** Overall pass/fail */
  passed: boolean;
  /** Summary message */
  summary: string;
}

/**
 * Options for the generateVariants function.
 */
export interface GenerateOptions {
  /** Include RTL variants (Arabic, Hebrew). Default: true */
  includeRTL?: boolean;
  /** Include CJK variants (Chinese, Japanese, Korean). Default: true */
  includeCJK?: boolean;
  /** Include emoji variants. Default: true */
  includeEmoji?: boolean;
  /** Include zero-width character variants. Default: true */
  includeZeroWidth?: boolean;
  /** Include numeric-heavy variants. Default: true */
  includeNumeric?: boolean;
  /** Include mixed-script variants. Default: true */
  includeMixed?: boolean;
  /** Multiplier for long/short string lengths. Default: 1.0 */
  lengthMultiplier?: number;
}

/**
 * Report format options.
 */
export type ReportFormat = "table" | "json" | "markdown";

/**
 * Options for the reporter.
 */
export interface ReportOptions {
  format: ReportFormat;
  /** Include passing results in the report. Default: false (failures only) */
  includePassingResults?: boolean;
  /** Title shown at top of report */
  title?: string;
  /** Max column width for table format */
  tableMaxWidth?: number;
}
