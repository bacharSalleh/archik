import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import {
  injectBackground,
  inlineThemeVars,
  isThemeName,
  SOFT_MINT_THEME_TOKENS as T,
  LIGHT_THEME_TOKENS,
} from "./themeTokens.ts";

const css = readFileSync(resolve(__dirname, "../index.css"), "utf-8");

function cssBlock(selector: string): Record<string, string> {
  const start = css.indexOf(`${selector} {`);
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

describe("soft-mint theme", () => {
  it("is a known theme name", () => {
    expect(isThemeName("soft-mint")).toBe(true);
    expect(isThemeName("neon")).toBe(false);
  });

  it("CSS block matches the exported token table", () => {
    const block = cssBlock('[data-theme="soft-mint"]');
    for (const [name, value] of Object.entries(T)) {
      expect(block[name], name).toBe(value);
    }
  });

  it("defines every token the light table defines", () => {
    for (const name of Object.keys(LIGHT_THEME_TOKENS)) {
      expect(T[name], name).toBeDefined();
    }
  });

  it("inlines tokens and background for soft-mint", () => {
    expect(inlineThemeVars(`<g fill="var(--archik-fg)"/>`, "soft-mint")).toContain(
      T["--archik-fg"],
    );
    expect(
      injectBackground(`<svg viewBox="0 0 10 10"></svg>`, "soft-mint"),
    ).toContain(`fill="${T["--archik-canvas"]}"`);
  });

  it("meets WCAG AA (4.5:1) for text on every main surface", () => {
    const surfaces = [
      T["--archik-canvas"]!,
      T["--archik-panel"]!,
      T["--archik-surface"]!,
      T["--archik-surface-hover"]!,
    ];
    const texts = ["--archik-fg", "--archik-fg-dim", "--archik-fg-muted"];
    for (const s of surfaces) {
      for (const t of texts) {
        expect(contrast(T[t]!, s), `${t} on ${s}`).toBeGreaterThanOrEqual(4.5);
      }
    }
    for (const s of surfaces.slice(0, 3)) {
      for (const t of ["--archik-accent", "--archik-success", "--archik-warning", "--archik-danger"]) {
        expect(contrast(T[t]!, s), `${t} on ${s}`).toBeGreaterThanOrEqual(4.5);
      }
    }
  });

  it("meets WCAG AA for primary and danger buttons, including hover", () => {
    expect(contrast("#ffffff", T["--archik-accent"]!)).toBeGreaterThanOrEqual(4.5);
    expect(contrast("#ffffff", "#12603a")).toBeGreaterThanOrEqual(4.5);
    expect(contrast("#ffffff", T["--archik-danger"]!)).toBeGreaterThanOrEqual(4.5);
  });
});
