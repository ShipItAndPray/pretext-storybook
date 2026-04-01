# @shipitandpray/pretext-storybook

**Stress-test UI components with dynamic text. Flags overflow before it ships.**

**[Live Demo](https://shipitandpray.github.io/pretext-storybook/)**

---

Most component libraries only test with happy-path text. Real users type Arabic, paste emoji, enter 200-character usernames, and use CJK scripts. This library generates 25+ stress-test variants from any base text string and checks each one against your container constraints — catching layout breakage before it reaches production.

## What it does

- Generates **25 text stress variants** per slot: long strings, RTL (Arabic + Hebrew), CJK (Chinese, Japanese, Korean), emoji, zero-width chars, bidi overrides, homoglyphs, numbers, punctuation, whitespace edge cases, and mixed scripts
- Measures each variant against **container width/height constraints** using a fast built-in approximation (no DOM required)
- Returns structured **pass/fail results** with exact pixel measurements and failure reasons
- Formats results as **table, JSON, or Markdown** for CI output or Storybook addon panels
- Works in Node, browser, and CI — no canvas or DOM required for the core library

## Install

```bash
npm install @shipitandpray/pretext-storybook
# optional: install pretext for real canvas-based measurement
npm install @chenglou/pretext
```

## Quick Start

```ts
import { runStressTest, formatReport } from "@shipitandpray/pretext-storybook";

const result = runStressTest({
  id: "btn-primary",
  label: "Primary Button",
  slots: [
    {
      name: "label",
      baseText: "Submit",
      maxWidth: 140,
      fontSize: 14,
      fontWeight: 600,
      allowTruncation: true,
    },
  ],
});

console.log(formatReport(result, { format: "table" }));
// => table showing all 25 variants, measured widths, and PASS/FAIL per variant
```

## API

### `generateVariants(baseText, count?, options?)`

Generates stress-test text variants from a base string.

```ts
import { generateVariants } from "@shipitandpray/pretext-storybook";

const variants = generateVariants("Submit", 10, {
  includeRTL: true,
  includeCJK: true,
  includeEmoji: true,
  includeZeroWidth: true,
  includeNumeric: true,
  includeMixed: true,
});
// => TextVariant[] with tag, label, text, category
```

**Built-in variant tags:**

| Tag | Category | Description |
|-----|----------|-------------|
| `long` | length | 5x repeat of base text |
| `short` | length | Quarter-length of base |
| `single-char` | length | Single `A` character |
| `all-caps` | length | Uppercased base |
| `long-word` | length | Single unbreakable word |
| `rtl-arabic` | script | Arabic right-to-left text |
| `rtl-hebrew` | script | Hebrew right-to-left text |
| `cjk-chinese` | script | Simplified Chinese characters |
| `cjk-japanese` | script | Japanese hiragana + kanji |
| `cjk-korean` | script | Korean hangul |
| `emoji-only` | unicode | Pure emoji string |
| `emoji-mixed` | unicode | Text with inline emoji |
| `zero-width` | unicode | Zero-width spaces/joiners injected |
| `bidi-override` | unicode | Bidi RTL override character |
| `homoglyphs` | unicode | Cyrillic lookalike substitution |
| `numbers` | numeric | Digit-only string |
| `large-number` | numeric | `1,234,567,890.99` |
| `negative-decimal` | numeric | `-9,999,999.00` |
| `punctuation` | punctuation | Punctuation-heavy text |
| `all-punctuation` | punctuation | Pure symbol string |
| `multiline` | whitespace | 3-line newline-separated text |
| `trailing-spaces` | whitespace | 10 trailing spaces |
| `leading-spaces` | whitespace | 10 leading spaces |
| `mixed-script` | mixed | Latin + CJK + Arabic |
| `mixed-emoji-rtl` | mixed | Emoji + RTL mix |

---

### `runStressTest(component, options?)`

Runs all variants through a component's slots and returns structured results.

```ts
import { runStressTest } from "@shipitandpray/pretext-storybook";
import type { ComponentCheck } from "@shipitandpray/pretext-storybook";

const component: ComponentCheck = {
  id: "nav-item",
  label: "Navigation Item",
  slots: [
    {
      name: "label",
      baseText: "Dashboard",
      maxWidth: 120,
      fontSize: 13,
      allowTruncation: false, // strict — no clipping allowed
    },
  ],
};

const result = runStressTest(component);
// result.passed => false (long and CJK variants will overflow)
// result.failCount => number of failing variants
// result.slotResults => full per-variant breakdown
```

### `runStressTests(components[], options?)`

Batch version — runs stress tests on multiple components at once.

---

### `formatReport(results, options)`

Formats results for output.

```ts
import { formatReport } from "@shipitandpray/pretext-storybook";

// Table (default) — for terminal / CI logs
console.log(formatReport(results, { format: "table" }));

// JSON — for programmatic consumption
const json = formatReport(results, { format: "json", includePassingResults: true });

// Markdown — for PR comments, Storybook addon panels
const md = formatReport(results, { format: "markdown", title: "Layout Stress Report" });
```

---

### `builtinMeasure`

The default measurement function used when `@chenglou/pretext` is not installed. Uses a character-width ratio table to approximate rendered text dimensions without DOM or canvas. Accurate enough for overflow detection in CI.

To use real browser-quality measurements, pass pretext's `measureText` as the `measure` option:

```ts
import { measureText } from "@chenglou/pretext";
import { runStressTest } from "@shipitandpray/pretext-storybook";

const result = runStressTest(component, { measure: measureText });
```

---

## Types

```ts
interface ComponentCheck {
  id: string;
  label: string;
  description?: string;
  slots: TextSlot[];
}

interface TextSlot {
  name: string;
  baseText: string;
  maxWidth: number;
  maxHeight?: number;
  fontSize?: number;        // default: 14
  fontFamily?: string;      // default: "system-ui"
  fontWeight?: number;      // default: 400
  letterSpacing?: number;   // default: 0
  allowTruncation?: boolean; // default: true
  maxLines?: number;
}

interface TextVariant {
  tag: string;
  label: string;
  text: string;
  category: "length" | "script" | "unicode" | "numeric" | "punctuation" | "whitespace" | "mixed";
}

interface StressResult {
  componentId: string;
  componentLabel: string;
  testedAt: string;
  slotResults: SlotCheckResult[];
  passCount: number;
  failCount: number;
  passed: boolean;
  summary: string;
}
```

## CI Integration

```yaml
# .github/workflows/text-stress.yml
- name: Run text stress tests
  run: node -e "
    import('@shipitandpray/pretext-storybook').then(({ runStressTests, formatReport, summarize }) => {
      const components = require('./stress-test.config.js');
      const results = runStressTests(components);
      console.log(formatReport(results, { format: 'table' }));
      const { failedComponents } = summarize(results);
      if (failedComponents > 0) process.exit(1);
    });
  "
```

## Development

```bash
npm run build      # tsup — ESM + CJS + types
npm test           # vitest
npm run typecheck  # tsc --noEmit
```

## License

MIT — [ShipItAndPray](https://github.com/ShipItAndPray)
