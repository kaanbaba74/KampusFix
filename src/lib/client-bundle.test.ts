import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { describe, expect, it } from "vitest";

const root = join(process.cwd(), "src");
const read = (file: string) => readFileSync(file, "utf8");

// Yalnızca tür içeren importlar derlemede silinir. "use server" dosyasının içeriği tarayıcıya gitmez.
function importsOf(source: string) {
  return [...source.matchAll(/^(?:import|export)\s+(?!type\b)(?:[^"';]*?\sfrom\s+)?["']([^"']+)["']/gm)].map(([, name]) => name);
}

function resolve(from: string, name: string) {
  const base = name.startsWith("@/") ? join(root, name.slice(2)) : name.startsWith(".") ? join(dirname(from), name) : null;
  return base && [`${base}.ts`, `${base}.tsx`, join(base, "index.ts")].find(existsSync);
}

function reaches(file: string, wanted: string, seen = new Set<string>()): boolean {
  if (seen.has(file)) return false;
  seen.add(file);
  const source = read(file);
  if (/^["']use server["']/.test(source)) return false;
  return importsOf(source).some((name) => {
    if (name === wanted) return true;
    const next = resolve(file, name);
    return Boolean(next && reaches(next, wanted, seen));
  });
}

const clientFiles = readdirSync(root, { recursive: true, encoding: "utf8" })
  .filter((name) => /\.tsx?$/.test(name) && !name.includes(".test."))
  .map((name) => join(root, name))
  .filter((file) => /^["']use client["']/.test(read(file)));
const reaching = (name: string) =>
  clientFiles.filter((file) => reaches(file, name)).map((file) => relative(root, file).replaceAll("\\", "/")).sort();

describe("tarayıcıya giden kod", () => {
  it("Zod'u yalnızca talep ve yorum formları yükler", () => {
    expect(reaching("zod")).toEqual(["features/requests/comment-form.tsx", "features/requests/quick-request-form.tsx", "features/requests/request-form.tsx"]);
  });

  it("Supabase ve sunucu modülü içermez", () => {
    expect(clientFiles.length).toBeGreaterThan(10);
    for (const name of ["@supabase/supabase-js", "@supabase/ssr", "server-only"]) expect(reaching(name)).toEqual([]);
  });
});
