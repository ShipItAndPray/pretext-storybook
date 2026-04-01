import { describe, it, expect } from "vitest";
import {
  generateVariants,
  listVariantTags,
  variantCount,
} from "../generator.js";

describe("generateVariants", () => {
  it("returns an array of TextVariants for a simple base text", () => {
    const variants = generateVariants("Submit");
    expect(Array.isArray(variants)).toBe(true);
    expect(variants.length).toBeGreaterThan(0);
  });

  it("each variant has required fields", () => {
    const variants = generateVariants("Hello World");
    for (const v of variants) {
      expect(typeof v.tag).toBe("string");
      expect(typeof v.label).toBe("string");
      expect(typeof v.text).toBe("string");
      expect(typeof v.category).toBe("string");
      expect(v.text.length).toBeGreaterThan(0);
    }
  });

  it("respects the count parameter", () => {
    const variants = generateVariants("Button label", 5);
    expect(variants.length).toBe(5);
  });

  it("returns fewer variants when RTL is disabled", () => {
    const all = generateVariants("test");
    const noRTL = generateVariants("test", undefined, { includeRTL: false });
    expect(noRTL.length).toBeLessThan(all.length);
  });

  it("returns fewer variants when CJK is disabled", () => {
    const all = generateVariants("test");
    const noCJK = generateVariants("test", undefined, { includeCJK: false });
    expect(noCJK.length).toBeLessThan(all.length);
  });

  it("returns fewer variants when emoji is disabled", () => {
    const all = generateVariants("test");
    const noEmoji = generateVariants("test", undefined, { includeEmoji: false });
    expect(noEmoji.length).toBeLessThan(all.length);
  });

  it("returns fewer variants when zero-width chars are disabled", () => {
    const all = generateVariants("test");
    const noZW = generateVariants("test", undefined, { includeZeroWidth: false });
    expect(noZW.length).toBeLessThan(all.length);
  });

  it("returns fewer variants when numeric is disabled", () => {
    const all = generateVariants("test");
    const noNum = generateVariants("test", undefined, { includeNumeric: false });
    expect(noNum.length).toBeLessThan(all.length);
  });

  it("returns fewer variants when mixed is disabled", () => {
    const all = generateVariants("test");
    const noMixed = generateVariants("test", undefined, { includeMixed: false });
    expect(noMixed.length).toBeLessThan(all.length);
  });

  it("includes a 'long' variant that is longer than the base", () => {
    const base = "Submit";
    const variants = generateVariants(base);
    const longV = variants.find((v) => v.tag === "long");
    expect(longV).toBeDefined();
    expect(longV!.text.length).toBeGreaterThan(base.length);
  });

  it("includes an 'short' variant that is shorter than the base", () => {
    const base = "Submit order";
    const variants = generateVariants(base);
    const shortV = variants.find((v) => v.tag === "short");
    expect(shortV).toBeDefined();
    expect(shortV!.text.length).toBeLessThan(base.length);
  });

  it("includes RTL Arabic variant with Arabic script", () => {
    const variants = generateVariants("Hello");
    const arabic = variants.find((v) => v.tag === "rtl-arabic");
    expect(arabic).toBeDefined();
    // Arabic block: \u0600–\u06FF
    expect(/[\u0600-\u06FF]/.test(arabic!.text)).toBe(true);
  });

  it("includes CJK Chinese variant with CJK characters", () => {
    const variants = generateVariants("Hello");
    const cjk = variants.find((v) => v.tag === "cjk-chinese");
    expect(cjk).toBeDefined();
    expect(/[\u4E00-\u9FFF]/.test(cjk!.text)).toBe(true);
  });

  it("includes emoji-only variant with emoji characters", () => {
    const variants = generateVariants("Go");
    const emoji = variants.find((v) => v.tag === "emoji-only");
    expect(emoji).toBeDefined();
    // Check for emoji-range codepoints
    expect([...emoji!.text].some((c) => (c.codePointAt(0) ?? 0) > 0x1f000)).toBe(true);
  });

  it("includes zero-width-space variant containing zero-width chars", () => {
    const variants = generateVariants("Hello");
    const zw = variants.find((v) => v.tag === "zero-width");
    expect(zw).toBeDefined();
    expect(zw!.text).toMatch(/[\u200B\u200C\u200D]/);
  });

  it("includes numbers-only variant with only digit characters", () => {
    const variants = generateVariants("Foo bar");
    const nums = variants.find((v) => v.tag === "numbers");
    expect(nums).toBeDefined();
    expect(nums!.text).toMatch(/^[0-9]+$/);
  });

  it("includes multiline variant with newline characters", () => {
    const variants = generateVariants("Hello");
    const ml = variants.find((v) => v.tag === "multiline");
    expect(ml).toBeDefined();
    expect(ml!.text).toContain("\n");
  });

  it("variant tags are unique", () => {
    const variants = generateVariants("test");
    const tags = variants.map((v) => v.tag);
    const unique = new Set(tags);
    expect(unique.size).toBe(tags.length);
  });

  it("all-caps variant is the uppercased base", () => {
    const base = "click me";
    const variants = generateVariants(base);
    const caps = variants.find((v) => v.tag === "all-caps");
    expect(caps!.text).toBe(base.toUpperCase());
  });

  it("handles empty string base without crashing", () => {
    expect(() => generateVariants("")).not.toThrow();
  });

  it("handles single character base without crashing", () => {
    const variants = generateVariants("X");
    expect(variants.length).toBeGreaterThan(0);
  });

  it("handles very long base text without crashing", () => {
    const long = "A".repeat(500);
    expect(() => generateVariants(long)).not.toThrow();
  });

  it("lengthMultiplier affects long-variant length", () => {
    const base = "Hello";
    const v1 = generateVariants(base, undefined, { lengthMultiplier: 1 });
    const v2 = generateVariants(base, undefined, { lengthMultiplier: 3 });
    const long1 = v1.find((v) => v.tag === "long")!;
    const long2 = v2.find((v) => v.tag === "long")!;
    expect(long2.text.length).toBeGreaterThanOrEqual(long1.text.length);
  });
});

describe("listVariantTags", () => {
  it("returns an array of strings", () => {
    const tags = listVariantTags();
    expect(Array.isArray(tags)).toBe(true);
    tags.forEach((t) => expect(typeof t).toBe("string"));
  });

  it("includes expected core tags", () => {
    const tags = listVariantTags();
    expect(tags).toContain("long");
    expect(tags).toContain("short");
    expect(tags).toContain("rtl-arabic");
    expect(tags).toContain("cjk-chinese");
    expect(tags).toContain("emoji-only");
    expect(tags).toContain("zero-width");
    expect(tags).toContain("numbers");
  });
});

describe("variantCount", () => {
  it("returns a positive number", () => {
    expect(variantCount()).toBeGreaterThan(0);
  });

  it("matches listVariantTags length", () => {
    expect(variantCount()).toBe(listVariantTags().length);
  });
});
