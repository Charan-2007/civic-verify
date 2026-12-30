import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";

const SRC_DIR = path.resolve(import.meta.dirname, ".");
const SKIP_FILES = new Set([
  "static-audit.test.ts",
  // Third-party vendored @affectui files inject self-contained CSS strings
  "thinking-loader-clean.tsx",
  "tool-call-card-clean.tsx",
]);

function walk(dir: string): string[] {
  const results: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walk(full));
    } else if (
      /\.(ts|tsx)$/.test(entry.name) &&
      !entry.name.includes(".test.") &&
      !entry.name.includes(".spec.") &&
      !SKIP_FILES.has(entry.name)
    ) {
      results.push(full);
    }
  }
  return results;
}

describe("Static design-rule audit", () => {
  const files = walk(SRC_DIR);

  it("contains no hardcoded hex colors in app components", () => {
    const offenders: string[] = [];
    for (const file of files) {
      const content = fs.readFileSync(file, "utf-8");
      if (/#[0-9a-fA-F]{3,8}\b/.test(content)) {
        offenders.push(path.relative(SRC_DIR, file));
      }
    }
    expect(offenders).toEqual([]);
  });

  it("contains no raw <select>, input type=date, window.alert, or window.confirm", () => {
    const offenders: string[] = [];
    const forbidden = [
      /<select[\s>]/,
      /type=["']date["']/,
      /\bwindow\.alert\b/,
      /\bwindow\.confirm\b/,
    ];
    for (const file of files) {
      const content = fs.readFileSync(file, "utf-8");
      for (const re of forbidden) {
        if (re.test(content)) {
          offenders.push(`${path.relative(SRC_DIR, file)} matched ${re}`);
        }
      }
    }
    expect(offenders).toEqual([]);
  });
});
