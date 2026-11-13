import { describe, expect, it } from "vitest";
import {
  DARK_THEME_TOKENS,
  LIGHT_THEME_TOKENS,
  SOFT_MINT_THEME_TOKENS,
} from "./themeTokens.ts";

const THEMES: Record<string, Record<string, string>> = {
  dark: DARK_THEME_TOKENS,
  light: LIGHT_THEME_TOKENS,
  "soft-mint": SOFT_MINT_THEME_TOKENS,
};

// Known gaps in the theme tables today (reported on WP-7; source not changed).
// Remove an entry once its table gains the token: the test fails on a stale
// entry, so this list cannot hide a fixed or new gap.
const KNOWN_MISSING: Record<string, readonly string[]> = {
  dark: ["--archik-container-border"],
  light: ["--archik-container-border"],
};

const themeNames = Object.keys(THEMES);

// Every token name any theme defines. A theme must define all of them,
// except the known gaps above.
const allTokenNames = [
  ...new Set(themeNames.flatMap((theme) => Object.keys(THEMES[theme]!))),
].sort();

// Hex (#rgb, #rgba, #rrggbb, #rrggbbaa) or a plain rgb/rgba/hsl/hsla call.
const COLOR_PATTERN =
  /^(#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})|(rgb|rgba|hsl|hsla)\([^()]*\))$/i;

describe("theme token parity", () => {
  it("has a non-empty token list", () => {
    expect(allTokenNames.length).toBeGreaterThan(0);
  });

  it.each(themeNames)("%s defines every token and no extra ones", (theme) => {
    const gaps = KNOWN_MISSING[theme] ?? [];
    const expected = allTokenNames.filter((name) => !gaps.includes(name));
    expect(Object.keys(THEMES[theme]!).sort()).toEqual(expected);
  });

  it.each(themeNames)("%s has a valid color string for every token", (theme) => {
    const invalid = Object.entries(THEMES[theme]!)
      .filter(([, value]) => !COLOR_PATTERN.test(value))
      .map(([name, value]) => `${name}: ${value}`);
    expect(invalid).toEqual([]);
  });
});
