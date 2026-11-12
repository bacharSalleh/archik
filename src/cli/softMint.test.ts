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

function rgb(hex: string): number[] {
  return [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
}

/** Composite `fg` at `alpha` over `bg` (what color-mix(..., transparent) paints). */
function tint(fg: string, alpha: number, bg: string): string {
  const f = rgb(fg);
  const b = rgb(bg);
  return (
    "#" +
    f
      .map((v, i) =>
        Math.round(v * alpha + b[i]! * (1 - alpha))
          .toString(16)
          .padStart(2, "0"),
      )
      .join("")
  );
}

/** Reads the `NN%` mix of a `.archik-pill--<name>` background from the CSS. */
function pillMix(name: string): { token: string; alpha: number } {
  const start = css.indexOf(`.archik-pill--${name} {`);
  const body = css.slice(start, css.indexOf("}", start));
  const m = body.match(/background:\s*color-mix\([^,]+,\s*var\((--archik-[a-z-]+)\)\s*(\d+)%/);
  if (!m) throw new Error(`no tinted background for pill ${name}`);
  return { token: m[1]!, alpha: Number(m[2]) / 100 };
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

  it("meets WCAG AA for accent text on the hover surface", () => {
    expect(
      contrast(T["--archik-accent"]!, T["--archik-surface-hover"]!),
    ).toBeGreaterThanOrEqual(4.5);
  });

  it("meets WCAG AA for every pill text on its tinted background", () => {
    const surfaces = ["--archik-canvas", "--archik-panel", "--archik-surface"];
    for (const name of ["info", "success", "warning", "danger"]) {
      const { token, alpha } = pillMix(name);
      const fg = T[name === "info" ? "--archik-accent" : token]!;
      for (const s of surfaces) {
        const bg = tint(T[token]!, alpha, T[s]!);
        expect(contrast(fg, bg), `pill ${name} on ${s}`).toBeGreaterThanOrEqual(4.5);
      }
    }
  });

  it("keeps the focus-step hover icon at 3:1 (UI component) or better", () => {
    for (const s of ["--archik-canvas", "--archik-panel"]) {
      const bg = tint(T["--archik-accent"]!, 0.22, T[s]!);
      expect(contrast(T["--archik-accent"]!, bg), s).toBeGreaterThanOrEqual(3);
    }
  });

  it("meets WCAG AA for primary and danger buttons, including hover", () => {
    expect(contrast("#ffffff", T["--archik-accent"]!)).toBeGreaterThanOrEqual(4.5);
    expect(contrast("#ffffff", "#0e5633")).toBeGreaterThanOrEqual(4.5);
    expect(contrast("#ffffff", T["--archik-danger"]!)).toBeGreaterThanOrEqual(4.5);
  });
});
