import type {
  ComponentCheck,
  TextSlot,
  TextVariant,
  SlotCheckResult,
  StressResult,
} from "./types.js";
import { generateVariants } from "./generator.js";
import type { GenerateOptions } from "./types.js";

/**
 * Pretext-compatible measurement interface.
 * When @chenglou/pretext is installed, pass its measureText function here.
 * Otherwise, the built-in canvas-based approximation is used.
 */
export interface MeasureTextFn {
  (
    text: string,
    options: {
      fontSize: number;
      fontFamily: string;
      fontWeight: number;
      letterSpacing: number;
    }
  ): { width: number; height: number };
}

/**
 * Character-width lookup table for approximation without canvas/DOM.
 * Based on typical system-ui metrics at 1px font-size.
 */
const CHAR_WIDTH_RATIOS: Record<string, number> = {
  // Narrow chars
  i: 0.28,
  l: 0.28,
  r: 0.38,
  t: 0.35,
  f: 0.35,
  j: 0.28,
  "1": 0.45,
  // Wide chars
  W: 0.85,
  M: 0.82,
  m: 0.82,
  w: 0.75,
  // Medium chars (default ~0.55)
};

/**
 * Estimate text width in pixels using a simple character-width model.
 * Accurate enough for pass/fail overflow detection in tests.
 *
 * CJK characters are ~1em wide, RTL chars similar to Latin, emoji ~1.2em.
 */
function approximateTextWidth(
  text: string,
  fontSize: number,
  fontWeight: number,
  letterSpacing: number
): number {
  let width = 0;
  const boldMult = fontWeight >= 600 ? 1.08 : 1.0;

  for (const char of text) {
    const code = char.codePointAt(0) ?? 0;

    if (
      // CJK Unified Ideographs
      (code >= 0x4e00 && code <= 0x9fff) ||
      // Hiragana
      (code >= 0x3040 && code <= 0x309f) ||
      // Katakana
      (code >= 0x30a0 && code <= 0x30ff) ||
      // Hangul
      (code >= 0xac00 && code <= 0xd7af)
    ) {
      width += fontSize * 1.0;
    } else if (
      // Emoji range (rough)
      (code >= 0x1f300 && code <= 0x1faff) ||
      (code >= 0x2600 && code <= 0x26ff) ||
      (code >= 0x2700 && code <= 0x27bf)
    ) {
      width += fontSize * 1.2;
    } else if (
      // Arabic
      (code >= 0x0600 && code <= 0x06ff) ||
      // Hebrew
      (code >= 0x0590 && code <= 0x05ff)
    ) {
      width += fontSize * 0.6;
    } else if (char === "\n" || char === "\r") {
      // Newlines don't add width; handled in height
      width += 0;
    } else if (char === " ") {
      width += fontSize * 0.3;
    } else if (
      // Zero-width chars
      char === "\u200B" ||
      char === "\u200C" ||
      char === "\u200D" ||
      char === "\uFEFF" ||
      char === "\u202E" ||
      char === "\u202C"
    ) {
      width += 0;
    } else {
      const ratio = CHAR_WIDTH_RATIOS[char] ?? 0.55;
      width += fontSize * ratio;
    }
    width += letterSpacing;
  }

  return Math.round(width * boldMult);
}

/**
 * Estimate how many lines text would wrap to given a container width.
 */
function estimateLineCount(
  text: string,
  containerWidth: number,
  fontSize: number,
  fontWeight: number,
  letterSpacing: number
): number {
  const lines = text.split("\n");
  let totalLines = 0;

  for (const line of lines) {
    const lineWidth = approximateTextWidth(line, fontSize, fontWeight, letterSpacing);
    if (containerWidth <= 0) {
      totalLines += 1;
    } else {
      totalLines += Math.max(1, Math.ceil(lineWidth / containerWidth));
    }
  }

  return totalLines;
}

/**
 * Built-in text measurement approximation (no DOM/canvas required).
 * Suitable for CI environments and unit tests.
 */
export const builtinMeasure: MeasureTextFn = (text, opts) => {
  const { fontSize, fontFamily: _fontFamily, fontWeight, letterSpacing } = opts;
  const lines = text.split("\n");
  let maxWidth = 0;

  for (const line of lines) {
    const w = approximateTextWidth(line, fontSize, fontWeight, letterSpacing);
    if (w > maxWidth) maxWidth = w;
  }

  const lineHeight = fontSize * 1.4;
  const height = lines.length * lineHeight;

  return { width: maxWidth, height };
};

/**
 * Check a single TextSlot against a single TextVariant.
 */
export function checkSlot(
  slot: TextSlot,
  variant: TextVariant,
  measure: MeasureTextFn = builtinMeasure
): SlotCheckResult {
  const fontSize = slot.fontSize ?? 14;
  const fontFamily = slot.fontFamily ?? "system-ui";
  const fontWeight = slot.fontWeight ?? 400;
  const letterSpacing = slot.letterSpacing ?? 0;
  const maxLines = slot.maxLines ?? Infinity;
  const allowTruncation = slot.allowTruncation ?? true;

  const { width: measuredWidth, height: measuredHeight } = measure(variant.text, {
    fontSize,
    fontFamily,
    fontWeight,
    letterSpacing,
  });

  const overflows = measuredWidth > slot.maxWidth;
  const heightOverflows =
    slot.maxHeight !== undefined ? measuredHeight > slot.maxHeight : false;

  const lineCount = estimateLineCount(
    variant.text,
    slot.maxWidth,
    fontSize,
    fontWeight,
    letterSpacing
  );
  const exceedsMaxLines = lineCount > maxLines;

  // Truncation: text exceeds width but ellipsis is allowed
  const truncated = overflows && allowTruncation;

  // Determine pass/fail
  let passed = true;
  let failReason: string | undefined;

  if (overflows && !allowTruncation) {
    passed = false;
    failReason = `Text overflows container (${measuredWidth}px > ${slot.maxWidth}px) and truncation is not allowed`;
  } else if (heightOverflows) {
    passed = false;
    failReason = `Text height overflows container (${measuredHeight}px > ${slot.maxHeight!}px)`;
  } else if (exceedsMaxLines && !allowTruncation) {
    passed = false;
    failReason = `Text exceeds max lines (${lineCount} > ${maxLines})`;
  }

  return {
    slotName: slot.name,
    variant,
    measuredWidth,
    measuredHeight,
    overflows,
    exceedsMaxLines,
    truncated,
    passed,
    failReason,
  };
}

/**
 * Options for runStressTest.
 */
export interface StressTestOptions {
  /** Custom measure function. Defaults to builtinMeasure. */
  measure?: MeasureTextFn;
  /** Variant generation options. */
  generateOptions?: GenerateOptions;
  /** Max number of variants per slot. Default: all. */
  variantCount?: number;
}

/**
 * Run a full stress test on a ComponentCheck.
 * Generates variants for each slot and checks each variant.
 */
export function runStressTest(
  component: ComponentCheck,
  options: StressTestOptions = {}
): StressResult {
  const { measure = builtinMeasure, generateOptions = {}, variantCount } = options;
  const testedAt = new Date().toISOString();
  const slotResults: SlotCheckResult[] = [];

  for (const slot of component.slots) {
    const variants = generateVariants(slot.baseText, variantCount, generateOptions);
    for (const variant of variants) {
      const result = checkSlot(slot, variant, measure);
      slotResults.push(result);
    }
  }

  const passCount = slotResults.filter((r) => r.passed).length;
  const failCount = slotResults.filter((r) => !r.passed).length;
  const passed = failCount === 0;

  const summary = passed
    ? `All ${passCount} slot/variant combinations passed.`
    : `${failCount} of ${slotResults.length} slot/variant combinations failed.`;

  return {
    componentId: component.id,
    componentLabel: component.label,
    testedAt,
    slotResults,
    passCount,
    failCount,
    passed,
    summary,
  };
}

/**
 * Run stress tests on multiple components.
 */
export function runStressTests(
  components: ComponentCheck[],
  options: StressTestOptions = {}
): StressResult[] {
  return components.map((c) => runStressTest(c, options));
}
