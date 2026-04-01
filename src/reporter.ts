import type { StressResult, SlotCheckResult, ReportOptions, ReportFormat } from "./types.js";

// ── Helpers ────────────────────────────────────────────────────────────────

function pad(str: string, len: number, char = " "): string {
  if (str.length >= len) return str.slice(0, len);
  return str + char.repeat(len - str.length);
}

function formatStatus(passed: boolean): string {
  return passed ? "PASS" : "FAIL";
}

// ── Table format ───────────────────────────────────────────────────────────

function renderTable(results: StressResult[], opts: ReportOptions): string {
  const maxWidth = opts.tableMaxWidth ?? 120;
  const includePass = opts.includePassingResults ?? false;
  const title = opts.title ?? "Pretext Storybook Stress Test Report";

  const lines: string[] = [];

  lines.push("=".repeat(maxWidth));
  lines.push(title);
  lines.push("=".repeat(maxWidth));
  lines.push("");

  for (const result of results) {
    lines.push(`Component: ${result.componentLabel} (${result.componentId})`);
    lines.push(`Tested at: ${result.testedAt}`);
    lines.push(`Summary:   ${result.summary}`);
    lines.push(`Overall:   ${result.passed ? "PASS" : "FAIL"}`);
    lines.push("");

    const relevantRows = includePass
      ? result.slotResults
      : result.slotResults.filter((r) => !r.passed);

    if (relevantRows.length === 0) {
      lines.push("  (no failures to display)");
      lines.push("");
      continue;
    }

    const col1 = 14; // slot
    const col2 = 20; // variant tag
    const col3 = 8;  // status
    const col4 = 10; // width
    const col5 = maxWidth - col1 - col2 - col3 - col4 - 10; // reason

    const header =
      "  " +
      pad("Slot", col1) +
      pad("Variant", col2) +
      pad("Status", col3) +
      pad("Width(px)", col4) +
      pad("Fail Reason", col5);

    lines.push(header);
    lines.push("  " + "-".repeat(maxWidth - 2));

    for (const row of relevantRows) {
      const line =
        "  " +
        pad(row.slotName, col1) +
        pad(row.variant.tag, col2) +
        pad(formatStatus(row.passed), col3) +
        pad(String(row.measuredWidth), col4) +
        pad(row.failReason ?? "", col5);
      lines.push(line);
    }

    lines.push("");
  }

  lines.push("=".repeat(maxWidth));
  return lines.join("\n");
}

// ── JSON format ────────────────────────────────────────────────────────────

function renderJson(results: StressResult[], opts: ReportOptions): string {
  const includePass = opts.includePassingResults ?? false;

  const output = results.map((r) => ({
    componentId: r.componentId,
    componentLabel: r.componentLabel,
    testedAt: r.testedAt,
    passed: r.passed,
    passCount: r.passCount,
    failCount: r.failCount,
    summary: r.summary,
    slotResults: (includePass ? r.slotResults : r.slotResults.filter((s) => !s.passed)).map(
      (s) => ({
        slotName: s.slotName,
        variantTag: s.variant.tag,
        variantLabel: s.variant.label,
        variantText: s.variant.text,
        measuredWidth: s.measuredWidth,
        measuredHeight: s.measuredHeight,
        overflows: s.overflows,
        exceedsMaxLines: s.exceedsMaxLines,
        truncated: s.truncated,
        passed: s.passed,
        failReason: s.failReason,
      })
    ),
  }));

  return JSON.stringify(output, null, 2);
}

// ── Markdown format ────────────────────────────────────────────────────────

function escapeMarkdown(str: string): string {
  return str.replace(/[|\\`*_{}[\]()#+\-.!]/g, "\\$&");
}

function renderMarkdown(results: StressResult[], opts: ReportOptions): string {
  const includePass = opts.includePassingResults ?? false;
  const title = opts.title ?? "Pretext Storybook Stress Test Report";

  const lines: string[] = [];

  lines.push(`# ${title}`);
  lines.push("");

  // Summary table across all components
  lines.push("## Summary");
  lines.push("");
  lines.push("| Component | Tested At | Pass | Fail | Overall |");
  lines.push("|-----------|-----------|------|------|---------|");

  for (const r of results) {
    const overall = r.passed ? "✅ PASS" : "❌ FAIL";
    lines.push(
      `| ${escapeMarkdown(r.componentLabel)} | ${r.testedAt} | ${r.passCount} | ${r.failCount} | ${overall} |`
    );
  }

  lines.push("");

  // Detail per component
  for (const result of results) {
    lines.push(`## ${escapeMarkdown(result.componentLabel)}`);
    lines.push("");
    lines.push(`**ID:** \`${result.componentId}\``);
    lines.push(`**Result:** ${result.passed ? "✅ PASS" : "❌ FAIL"}`);
    lines.push(`**Summary:** ${result.summary}`);
    lines.push("");

    const rows = includePass ? result.slotResults : result.slotResults.filter((r) => !r.passed);

    if (rows.length === 0) {
      lines.push("_No failures detected._");
      lines.push("");
      continue;
    }

    lines.push("| Slot | Variant | Status | Width (px) | Fail Reason |");
    lines.push("|------|---------|--------|------------|-------------|");

    for (const row of rows) {
      const status = row.passed ? "✅" : "❌";
      const reason = row.failReason ? escapeMarkdown(row.failReason) : "";
      lines.push(
        `| \`${row.slotName}\` | ${escapeMarkdown(row.variant.tag)} | ${status} | ${row.measuredWidth} | ${reason} |`
      );
    }

    lines.push("");
  }

  return lines.join("\n");
}

// ── Public API ─────────────────────────────────────────────────────────────

/**
 * Format one or more StressResult objects into a human/machine-readable report.
 *
 * @param results - Array of stress test results (from runStressTest / runStressTests).
 * @param options - Controls format and filtering.
 * @returns Formatted string (table, JSON, or Markdown).
 */
export function formatReport(
  results: StressResult | StressResult[],
  options: ReportOptions = { format: "table" }
): string {
  const arr = Array.isArray(results) ? results : [results];

  switch (options.format) {
    case "json":
      return renderJson(arr, options);
    case "markdown":
      return renderMarkdown(arr, options);
    case "table":
    default:
      return renderTable(arr, options);
  }
}

/**
 * Quick helper: returns only the failing slot results across all components.
 */
export function getFailures(results: StressResult[]): SlotCheckResult[] {
  return results.flatMap((r) => r.slotResults.filter((s) => !s.passed));
}

/**
 * Quick helper: returns a count summary across all components.
 */
export function summarize(results: StressResult[]): {
  total: number;
  passed: number;
  failed: number;
  components: number;
  failedComponents: number;
} {
  const total = results.reduce((s, r) => s + r.slotResults.length, 0);
  const passed = results.reduce((s, r) => s + r.passCount, 0);
  const failed = results.reduce((s, r) => s + r.failCount, 0);
  const components = results.length;
  const failedComponents = results.filter((r) => !r.passed).length;
  return { total, passed, failed, components, failedComponents };
}
