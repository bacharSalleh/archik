import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const css = readFileSync(resolve(__dirname, "../index.css"), "utf-8");
const app = readFileSync(resolve(__dirname, "../ui/App.tsx"), "utf-8");

function cssBlock(selector: string): Record<string, string> {
  const start = css.indexOf(`${selector} {`);
  if (start < 0) throw new Error(`no CSS block for ${selector}`);
  const body = css.slice(start, css.indexOf("\n}", start));
  const out: Record<string, string> = {};
  for (const m of body.matchAll(/(--archik-[a-z-]+):\s*([^;]+);/g)) {
    out[m[1]!] = m[2]!.trim();
  }
  return out;
}

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}

function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi! + 0.05) / (lo! + 0.05);
}

const THEMES = [
  ':root,\n[data-theme="light"]',
  '[data-theme="dark"]',
  '[data-theme="soft-mint"]',
];

describe("active Review toggle", () => {
  for (const selector of THEMES) {
    it(`meets WCAG AA (4.5:1) in ${selector.replace(/\s+/g, " ")}`, () => {
      const t = cssBlock(selector);
      expect(t["--archik-review-bg"], "review-bg").toBeDefined();
      expect(t["--archik-review-fg"], "review-fg").toBeDefined();
      expect(
        contrast(t["--archik-review-fg"]!, t["--archik-review-bg"]!),
      ).toBeGreaterThanOrEqual(4.5);
    });
  }

  it("stays purple (blue channel highest, red above green)", () => {
    for (const selector of THEMES) {
      const bg = cssBlock(selector)["--archik-review-bg"]!;
      const [r, g, b] = [1, 3, 5].map((i) => parseInt(bg.slice(i, i + 2), 16));
      expect(b, selector).toBeGreaterThan(r!);
      expect(r, selector).toBeGreaterThan(g!);
    }
  });

  it("takes its colors from the theme tokens, not hard-coded values", () => {
    expect(app).not.toContain("#a855f7");
    expect(css).toMatch(/\.archik-btn-review-active[^{]*\{[^}]*var\(--archik-review-bg\)/);
    expect(css).toMatch(/\.archik-btn-review-active[^{]*\{[^}]*var\(--archik-review-fg\)/);
  });
});
