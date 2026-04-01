import type { TextVariant, GenerateOptions } from "./types.js";

/**
 * Built-in variant factories. Each returns a TextVariant given a base text and
 * an optional length multiplier.
 */

function longVariant(base: string, mult = 1): TextVariant {
  const repeated = base.repeat(Math.max(1, Math.ceil((5 * mult) / 1)));
  return {
    tag: "long",
    label: "Long string (5x repeat)",
    text: repeated,
    category: "length",
  };
}

function shortVariant(base: string): TextVariant {
  const short = base.length > 4 ? base.slice(0, Math.ceil(base.length / 4)) : "X";
  return {
    tag: "short",
    label: "Short string (quarter length)",
    text: short,
    category: "length",
  };
}

function singleCharVariant(): TextVariant {
  return {
    tag: "single-char",
    label: "Single character",
    text: "A",
    category: "length",
  };
}

function allCapsVariant(base: string): TextVariant {
  return {
    tag: "all-caps",
    label: "ALL CAPS",
    text: base.toUpperCase(),
    category: "length",
  };
}

function longWordVariant(base: string, mult = 1): TextVariant {
  const wordLen = Math.ceil(base.length * 2 * mult);
  const longWord = "Pneumonoultramicroscopicsilicovolcanoconiosis".slice(0, wordLen).padEnd(wordLen, "x");
  return {
    tag: "long-word",
    label: "Single very long word (no break opportunity)",
    text: longWord,
    category: "length",
  };
}

function rtlArabicVariant(base: string): TextVariant {
  // A realistic Arabic phrase about the component context length
  const arabic = "مرحباً بالعالم هذا نص عربي للاختبار والتحقق من التخطيط";
  const scaled = arabic.repeat(Math.max(1, Math.ceil(base.length / arabic.length)));
  return {
    tag: "rtl-arabic",
    label: "RTL Arabic text",
    text: scaled.slice(0, Math.max(base.length, 30)),
    category: "script",
  };
}

function rtlHebrewVariant(base: string): TextVariant {
  const hebrew = "שלום עולם בדיקת טקסט עברי לפריסה";
  const scaled = hebrew.repeat(Math.max(1, Math.ceil(base.length / hebrew.length)));
  return {
    tag: "rtl-hebrew",
    label: "RTL Hebrew text",
    text: scaled.slice(0, Math.max(base.length, 20)),
    category: "script",
  };
}

function cjkChineseVariant(base: string): TextVariant {
  const chinese = "你好世界这是一段中文测试文本用于验证布局是否正确处理中文字符";
  const scaled = chinese.repeat(Math.max(1, Math.ceil(base.length / chinese.length)));
  return {
    tag: "cjk-chinese",
    label: "CJK Chinese characters",
    text: scaled.slice(0, Math.max(base.length, 15)),
    category: "script",
  };
}

function cjkJapaneseVariant(base: string): TextVariant {
  const japanese = "こんにちは世界テキストレイアウトのテスト";
  const scaled = japanese.repeat(Math.max(1, Math.ceil(base.length / japanese.length)));
  return {
    tag: "cjk-japanese",
    label: "CJK Japanese (hiragana + kanji)",
    text: scaled.slice(0, Math.max(base.length, 15)),
    category: "script",
  };
}

function cjkKoreanVariant(base: string): TextVariant {
  const korean = "안녕하세요 세계 텍스트 레이아웃 테스트";
  const scaled = korean.repeat(Math.max(1, Math.ceil(base.length / korean.length)));
  return {
    tag: "cjk-korean",
    label: "CJK Korean (hangul)",
    text: scaled.slice(0, Math.max(base.length, 15)),
    category: "script",
  };
}

function emojiOnlyVariant(): TextVariant {
  return {
    tag: "emoji-only",
    label: "Emoji-only string",
    text: "🚀🔥💯🎉🤔😂🙌🦄🌈✨🎯🔮💎🏆🌟",
    category: "unicode",
  };
}

function emojiMixedVariant(base: string): TextVariant {
  const emojis = ["🚀", "🔥", "💯", "🎉", "🤔", "😂", "🙌", "🦄"];
  const words = base.split(" ");
  const mixed = words.map((w, i) => `${w}${emojis[i % emojis.length]}`).join(" ");
  return {
    tag: "emoji-mixed",
    label: "Text with inline emoji",
    text: mixed,
    category: "unicode",
  };
}

function zeroWidthVariant(base: string): TextVariant {
  // Insert zero-width spaces and joiners throughout
  const ZWS = "\u200B"; // zero-width space
  const ZWJ = "\u200D"; // zero-width joiner
  const ZWNJ = "\u200C"; // zero-width non-joiner
  const scattered = base
    .split("")
    .map((c, i) => {
      if (i % 3 === 0) return c + ZWS;
      if (i % 3 === 1) return c + ZWJ;
      return c + ZWNJ;
    })
    .join("");
  return {
    tag: "zero-width",
    label: "Zero-width characters injected",
    text: scattered,
    category: "unicode",
  };
}

function bidiOverrideVariant(base: string): TextVariant {
  // Wrap in bidi override to test bidirectional text handling
  const RLO = "\u202E"; // right-to-left override
  const PDF = "\u202C"; // pop directional formatting
  return {
    tag: "bidi-override",
    label: "Bidi override character (RTL force)",
    text: `${RLO}${base}${PDF}`,
    category: "unicode",
  };
}

function homoglyphVariant(base: string): TextVariant {
  // Replace common latin chars with Cyrillic/Greek lookalikes
  const map: Record<string, string> = {
    a: "а", // Cyrillic а
    e: "е", // Cyrillic е
    o: "о", // Cyrillic о
    p: "р", // Cyrillic р
    c: "с", // Cyrillic с
    x: "х", // Cyrillic х
    A: "А", // Cyrillic А
    B: "В", // Cyrillic В
    E: "Е", // Cyrillic Е
    H: "Н", // Cyrillic Н
    M: "М", // Cyrillic М
  };
  const replaced = base
    .split("")
    .map((c) => map[c] ?? c)
    .join("");
  return {
    tag: "homoglyphs",
    label: "Homoglyph substitution (Cyrillic lookalikes)",
    text: replaced,
    category: "unicode",
  };
}

function numbersOnlyVariant(base: string): TextVariant {
  const digits = "1234567890".repeat(Math.ceil(base.length / 10)).slice(0, base.length);
  return {
    tag: "numbers",
    label: "Numbers only",
    text: digits,
    category: "numeric",
  };
}

function largeNumberVariant(): TextVariant {
  return {
    tag: "large-number",
    label: "Large number with separators",
    text: "1,234,567,890.99",
    category: "numeric",
  };
}

function negativeDecimalVariant(): TextVariant {
  return {
    tag: "negative-decimal",
    label: "Negative decimal",
    text: "-9,999,999.00",
    category: "numeric",
  };
}

function punctuationHeavyVariant(base: string): TextVariant {
  const puncts = "!@#$%^&*()_+-=[]{}|;':\",./<>?";
  const scrambled = base
    .split("")
    .map((c, i) => (i % 4 === 0 ? puncts[i % puncts.length] : c))
    .join("");
  return {
    tag: "punctuation",
    label: "Punctuation-heavy text",
    text: scrambled,
    category: "punctuation",
  };
}

function allPunctuationVariant(): TextVariant {
  return {
    tag: "all-punctuation",
    label: "All punctuation / symbols",
    text: "!@#$%^&*(){}[]|\\;:'\"<>,.?/~`_-+=",
    category: "punctuation",
  };
}

function multilineVariant(base: string): TextVariant {
  return {
    tag: "multiline",
    label: "Multiline text with newlines",
    text: `${base}\n${base}\n${base}`,
    category: "whitespace",
  };
}

function trailingSpacesVariant(base: string): TextVariant {
  return {
    tag: "trailing-spaces",
    label: "Trailing whitespace",
    text: base + "          ",
    category: "whitespace",
  };
}

function leadingSpacesVariant(base: string): TextVariant {
  return {
    tag: "leading-spaces",
    label: "Leading whitespace",
    text: "          " + base,
    category: "whitespace",
  };
}

function mixedScriptVariant(base: string): TextVariant {
  return {
    tag: "mixed-script",
    label: "Mixed scripts (Latin + CJK + Arabic)",
    text: `Hello ${base.slice(0, 5)} 世界 مرحبا`,
    category: "mixed",
  };
}

function mixedEmojiRTLVariant(base: string): TextVariant {
  return {
    tag: "mixed-emoji-rtl",
    label: "Emoji + RTL mix",
    text: `🚀 ${base.slice(0, 8)} مرحبا 🔥`,
    category: "mixed",
  };
}

/**
 * All built-in variant factories, in the order they appear.
 * Each entry returns a TextVariant given (base, multiplier).
 */
type VariantFactory = (base: string, mult?: number) => TextVariant;

const ALL_FACTORIES: Array<{
  factory: VariantFactory;
  category: TextVariant["category"];
  requires: keyof GenerateOptions | null;
}> = [
  { factory: longVariant, category: "length", requires: null },
  { factory: shortVariant, category: "length", requires: null },
  { factory: singleCharVariant, category: "length", requires: null },
  { factory: allCapsVariant, category: "length", requires: null },
  { factory: longWordVariant, category: "length", requires: null },
  { factory: rtlArabicVariant, category: "script", requires: "includeRTL" },
  { factory: rtlHebrewVariant, category: "script", requires: "includeRTL" },
  { factory: cjkChineseVariant, category: "script", requires: "includeCJK" },
  { factory: cjkJapaneseVariant, category: "script", requires: "includeCJK" },
  { factory: cjkKoreanVariant, category: "script", requires: "includeCJK" },
  { factory: emojiOnlyVariant, category: "unicode", requires: "includeEmoji" },
  { factory: emojiMixedVariant, category: "unicode", requires: "includeEmoji" },
  { factory: zeroWidthVariant, category: "unicode", requires: "includeZeroWidth" },
  { factory: bidiOverrideVariant, category: "unicode", requires: "includeZeroWidth" },
  { factory: homoglyphVariant, category: "unicode", requires: null },
  { factory: numbersOnlyVariant, category: "numeric", requires: "includeNumeric" },
  { factory: largeNumberVariant, category: "numeric", requires: "includeNumeric" },
  { factory: negativeDecimalVariant, category: "numeric", requires: "includeNumeric" },
  { factory: punctuationHeavyVariant, category: "punctuation", requires: null },
  { factory: allPunctuationVariant, category: "punctuation", requires: null },
  { factory: multilineVariant, category: "whitespace", requires: null },
  { factory: trailingSpacesVariant, category: "whitespace", requires: null },
  { factory: leadingSpacesVariant, category: "whitespace", requires: null },
  { factory: mixedScriptVariant, category: "mixed", requires: "includeMixed" },
  { factory: mixedEmojiRTLVariant, category: "mixed", requires: "includeMixed" },
];

/**
 * Generates an array of stress test TextVariants for a given base text.
 *
 * @param baseText - The baseline text content of the component slot.
 * @param count    - Maximum number of variants to return. Default: all available.
 * @param options  - Controls which variant categories to include.
 */
export function generateVariants(
  baseText: string,
  count?: number,
  options: GenerateOptions = {}
): TextVariant[] {
  const {
    includeRTL = true,
    includeCJK = true,
    includeEmoji = true,
    includeZeroWidth = true,
    includeNumeric = true,
    includeMixed = true,
    lengthMultiplier = 1.0,
  } = options;

  const flags: Record<keyof GenerateOptions, boolean> = {
    includeRTL,
    includeCJK,
    includeEmoji,
    includeZeroWidth,
    includeNumeric,
    includeMixed,
    lengthMultiplier: true, // not a boolean gate
  };

  const variants: TextVariant[] = [];

  for (const entry of ALL_FACTORIES) {
    if (entry.requires !== null && !flags[entry.requires]) {
      continue;
    }
    const variant = entry.factory(baseText, lengthMultiplier);
    variants.push(variant);
  }

  if (count !== undefined && count > 0) {
    return variants.slice(0, count);
  }

  return variants;
}

/**
 * Returns all available variant tags (for introspection / documentation).
 */
export function listVariantTags(): string[] {
  return ALL_FACTORIES.map((e) => e.factory("x").tag);
}

/**
 * Returns the total number of built-in variant types.
 */
export function variantCount(): number {
  return ALL_FACTORIES.length;
}
