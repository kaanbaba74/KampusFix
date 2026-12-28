import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const css = readFileSync(new URL("./globals.css", import.meta.url), "utf8");
const tokens = new Map(
  [...css.matchAll(/--([\w-]+): light-dark\((#[0-9a-f]{6}), (#[0-9a-f]{6})\);/g)].map(
    ([, name, light, dark]) => [name, { light, dark }],
  ),
);

function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map((start) => {
    const channel = parseInt(hex.slice(start, start + 2), 16) / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(first: string, second: string, theme: "light" | "dark") {
  const [a, b] = [first, second].map((name) => {
    const token = tokens.get(name);
    if (!token) throw new Error(`Belirteç bulunamadı: ${name}`);
    return luminance(token[theme]);
  });
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

const surfaces = ["background", "card", "muted"];
const textPairs = [
  ...surfaces.flatMap((surface) =>
    ["foreground", "muted-foreground", "primary", "destructive"].map((text) => [text, surface]),
  ),
  ...[...tokens.keys()]
    .filter((name) => name.endsWith("-foreground") && name !== "muted-foreground")
    .map((name) => [name, name.replace(/-foreground$/, "")]),
];
const controlPairs = surfaces.flatMap((surface) => [
  ["ring", surface],
  ["input", surface],
]);

describe.each(["light", "dark"] as const)("%s tema kontrastı (WCAG AA)", (theme) => {
  it.each(textPairs)("metin: %s / %s en az 4.5", (text, surface) => {
    expect(contrast(text, surface, theme)).toBeGreaterThanOrEqual(4.5);
  });

  it.each(controlPairs)("odak ve kenarlık: %s / %s en az 3", (line, surface) => {
    expect(contrast(line, surface, theme)).toBeGreaterThanOrEqual(3);
  });
});
