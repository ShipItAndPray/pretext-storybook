import { describe, it, expect, vi } from "vitest";
import {
  builtinMeasure,
  checkSlot,
  runStressTest,
  runStressTests,
} from "../checker.js";
import type { TextSlot, TextVariant, ComponentCheck } from "../types.js";

// ── builtinMeasure ──────────────────────────────────────────────────────────

describe("builtinMeasure", () => {
  const defaultOpts = {
    fontSize: 14,
    fontFamily: "system-ui",
    fontWeight: 400,
    letterSpacing: 0,
  };

  it("returns positive width and height for normal text", () => {
    const result = builtinMeasure("Hello World", defaultOpts);
    expect(result.width).toBeGreaterThan(0);
    expect(result.height).toBeGreaterThan(0);
  });

  it("returns zero width for empty string", () => {
    const result = builtinMeasure("", defaultOpts);
    expect(result.width).toBe(0);
    // height is still 1 line
    expect(result.height).toBeGreaterThan(0);
  });

  it("returns wider measurement for longer text", () => {
    const short = builtinMeasure("Hi", defaultOpts);
    const long = builtinMeasure("Hello World, this is a much longer string", defaultOpts);
    expect(long.width).toBeGreaterThan(short.width);
  });

  it("returns taller measurement for multiline text", () => {
    const single = builtinMeasure("Hello", defaultOpts);
    const multi = builtinMeasure("Hello\nWorld\nLine3", defaultOpts);
    expect(multi.height).toBeGreaterThan(single.height);
  });

  it("CJK characters produce wider glyphs than same-length ASCII", () => {
    const ascii = builtinMeasure("ABCDE", defaultOpts);
    const cjk = builtinMeasure("你好世界测", defaultOpts);
    expect(cjk.width).toBeGreaterThan(ascii.width);
  });

  it("emoji produce wider/equal measurement vs same-count ASCII", () => {
    const ascii = builtinMeasure("AAAAA", defaultOpts);
    const emoji = builtinMeasure("🚀🔥💯🎉🤔", defaultOpts);
    expect(emoji.width).toBeGreaterThanOrEqual(ascii.width);
  });

  it("bold text is wider than normal weight", () => {
    const normal = builtinMeasure("Hello World", { ...defaultOpts, fontWeight: 400 });
    const bold = builtinMeasure("Hello World", { ...defaultOpts, fontWeight: 700 });
    expect(bold.width).toBeGreaterThan(normal.width);
  });

  it("letter spacing increases measured width", () => {
    const noSpacing = builtinMeasure("Hello", defaultOpts);
    const withSpacing = builtinMeasure("Hello", { ...defaultOpts, letterSpacing: 2 });
    expect(withSpacing.width).toBeGreaterThan(noSpacing.width);
  });

  it("zero-width characters do not increase width", () => {
    const normal = builtinMeasure("Hello", defaultOpts);
    const withZW = builtinMeasure("Hello\u200B\u200C\u200D", defaultOpts);
    expect(withZW.width).toBe(normal.width);
  });

  it("scales with fontSize", () => {
    const small = builtinMeasure("Hello", { ...defaultOpts, fontSize: 10 });
    const large = builtinMeasure("Hello", { ...defaultOpts, fontSize: 24 });
    expect(large.width).toBeGreaterThan(small.width);
    expect(large.height).toBeGreaterThan(small.height);
  });
});

// ── checkSlot ───────────────────────────────────────────────────────────────

describe("checkSlot", () => {
  const makeSlot = (overrides: Partial<TextSlot> = {}): TextSlot => ({
    name: "label",
    baseText: "Submit",
    maxWidth: 200,
    fontSize: 14,
    fontFamily: "system-ui",
    fontWeight: 400,
    letterSpacing: 0,
    allowTruncation: true,
    ...overrides,
  });

  const makeVariant = (overrides: Partial<TextVariant> = {}): TextVariant => ({
    tag: "test",
    label: "Test variant",
    text: "Hello",
    category: "length",
    ...overrides,
  });

  it("returns passed=true when text fits within maxWidth", () => {
    const slot = makeSlot({ maxWidth: 500 });
    const variant = makeVariant({ text: "Hi" });
    const result = checkSlot(slot, variant);
    expect(result.passed).toBe(true);
    expect(result.overflows).toBe(false);
  });

  it("returns overflows=true when text is wider than maxWidth", () => {
    const slot = makeSlot({ maxWidth: 1, allowTruncation: false });
    const variant = makeVariant({
      text: "This is an extremely long string that will definitely overflow any tiny container",
    });
    const result = checkSlot(slot, variant);
    expect(result.overflows).toBe(true);
  });

  it("passes with overflow when allowTruncation=true", () => {
    const slot = makeSlot({ maxWidth: 10, allowTruncation: true });
    const variant = makeVariant({ text: "Very long text that overflows" });
    const result = checkSlot(slot, variant);
    // overflows but still passes because truncation is allowed
    expect(result.overflows).toBe(true);
    expect(result.truncated).toBe(true);
    expect(result.passed).toBe(true);
  });

  it("fails with overflow when allowTruncation=false", () => {
    const slot = makeSlot({ maxWidth: 10, allowTruncation: false });
    const variant = makeVariant({ text: "Very long text that overflows" });
    const result = checkSlot(slot, variant);
    expect(result.passed).toBe(false);
    expect(result.failReason).toBeDefined();
  });

  it("fails when height exceeds maxHeight", () => {
    const slot = makeSlot({ maxHeight: 1, allowTruncation: true });
    const variant = makeVariant({ text: "Hello\nWorld\nThird line" });
    const result = checkSlot(slot, variant);
    expect(result.passed).toBe(false);
    expect(result.failReason).toContain("height");
  });

  it("passes when height is within maxHeight", () => {
    const slot = makeSlot({ maxHeight: 9999 });
    const variant = makeVariant({ text: "Hello" });
    const result = checkSlot(slot, variant);
    expect(result.passed).toBe(true);
  });

  it("uses custom measure function when provided", () => {
    const customMeasure = vi.fn().mockReturnValue({ width: 999, height: 20 });
    const slot = makeSlot({ maxWidth: 500, allowTruncation: false });
    const variant = makeVariant({ text: "Hi" });
    const result = checkSlot(slot, variant, customMeasure);
    expect(customMeasure).toHaveBeenCalledOnce();
    expect(result.measuredWidth).toBe(999);
    expect(result.overflows).toBe(true);
  });

  it("sets slotName from the slot", () => {
    const slot = makeSlot({ name: "badge-text" });
    const variant = makeVariant({ text: "Hi" });
    const result = checkSlot(slot, variant);
    expect(result.slotName).toBe("badge-text");
  });

  it("sets variant on the result", () => {
    const slot = makeSlot();
    const variant = makeVariant({ tag: "long", text: "Very long text" });
    const result = checkSlot(slot, variant);
    expect(result.variant.tag).toBe("long");
    expect(result.variant.text).toBe("Very long text");
  });

  it("exceedsMaxLines is true when line count exceeds limit", () => {
    const slot = makeSlot({ maxLines: 1, allowTruncation: false, maxWidth: 50 });
    // Text that wraps: each word is ~50px at 14px font, so 4 words = ~4 lines at width 50
    const variant = makeVariant({ text: "word1 word2 word3 word4" });
    const result = checkSlot(slot, variant);
    expect(result.exceedsMaxLines).toBe(true);
  });

  it("single char variant passes narrow container", () => {
    const slot = makeSlot({ maxWidth: 20, allowTruncation: true });
    const variant = makeVariant({ text: "A" });
    const result = checkSlot(slot, variant);
    expect(result.passed).toBe(true);
  });
});

// ── runStressTest ───────────────────────────────────────────────────────────

describe("runStressTest", () => {
  const makeComponent = (overrides: Partial<ComponentCheck> = {}): ComponentCheck => ({
    id: "btn-primary",
    label: "Primary Button",
    description: "Main CTA button",
    slots: [
      {
        name: "label",
        baseText: "Submit",
        maxWidth: 200,
        fontSize: 14,
        allowTruncation: true,
      },
    ],
    ...overrides,
  });

  it("returns a StressResult with required fields", () => {
    const result = runStressTest(makeComponent());
    expect(result.componentId).toBe("btn-primary");
    expect(result.componentLabel).toBe("Primary Button");
    expect(typeof result.testedAt).toBe("string");
    expect(Array.isArray(result.slotResults)).toBe(true);
    expect(typeof result.passCount).toBe("number");
    expect(typeof result.failCount).toBe("number");
    expect(typeof result.passed).toBe("boolean");
    expect(typeof result.summary).toBe("string");
  });

  it("generates slot results for each variant", () => {
    const result = runStressTest(makeComponent());
    // Should have results > 0 (one per variant)
    expect(result.slotResults.length).toBeGreaterThan(0);
  });

  it("passCount + failCount equals total slotResults length", () => {
    const result = runStressTest(makeComponent());
    expect(result.passCount + result.failCount).toBe(result.slotResults.length);
  });

  it("passed=true when all slots pass", () => {
    const component = makeComponent({
      slots: [
        {
          name: "label",
          baseText: "OK",
          maxWidth: 99999, // huge — nothing overflows
          allowTruncation: true,
        },
      ],
    });
    const result = runStressTest(component);
    expect(result.passed).toBe(true);
    expect(result.failCount).toBe(0);
  });

  it("passed=false when at least one slot fails", () => {
    const component = makeComponent({
      slots: [
        {
          name: "label",
          baseText: "This is a really long button label",
          maxWidth: 1, // absurdly narrow
          allowTruncation: false, // strict
        },
      ],
    });
    const result = runStressTest(component);
    expect(result.passed).toBe(false);
    expect(result.failCount).toBeGreaterThan(0);
  });

  it("respects variantCount option", () => {
    const result = runStressTest(makeComponent(), { variantCount: 3 });
    expect(result.slotResults.length).toBe(3); // 1 slot * 3 variants
  });

  it("handles component with multiple slots", () => {
    const component: ComponentCheck = {
      id: "card",
      label: "Card",
      slots: [
        { name: "title", baseText: "Card title", maxWidth: 300, allowTruncation: true },
        { name: "body", baseText: "Card body text", maxWidth: 400, allowTruncation: true },
      ],
    };
    const result = runStressTest(component, { variantCount: 5 });
    // 2 slots * 5 variants = 10 results
    expect(result.slotResults.length).toBe(10);
  });

  it("uses custom measure function", () => {
    const measure = vi.fn().mockReturnValue({ width: 50, height: 20 });
    const component = makeComponent();
    runStressTest(component, { measure, variantCount: 3 });
    expect(measure).toHaveBeenCalledTimes(3);
  });
});

// ── runStressTests (plural) ─────────────────────────────────────────────────

describe("runStressTests", () => {
  it("returns an array with one result per component", () => {
    const components: ComponentCheck[] = [
      {
        id: "comp-1",
        label: "Component 1",
        slots: [{ name: "text", baseText: "Hello", maxWidth: 200 }],
      },
      {
        id: "comp-2",
        label: "Component 2",
        slots: [{ name: "label", baseText: "World", maxWidth: 300 }],
      },
    ];
    const results = runStressTests(components, { variantCount: 2 });
    expect(results.length).toBe(2);
    expect(results[0].componentId).toBe("comp-1");
    expect(results[1].componentId).toBe("comp-2");
  });

  it("returns empty array for empty input", () => {
    const results = runStressTests([]);
    expect(results).toEqual([]);
  });
});
