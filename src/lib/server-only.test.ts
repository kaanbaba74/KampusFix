import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const privateEnv = /process\.env(?!\.(?:NEXT_PUBLIC_\w+|NODE_ENV)\b)/;
const serverOnlyImport = /^\s*import\s+["']server-only["']/m;

function isUnprotected(source: string) {
  return privateEnv.test(source) && !serverOnlyImport.test(source);
}

describe("server-only koruması", () => {
  it("korumasız gizli env kullanımını yakalar", () => {
    expect(isUnprotected("const k = process.env.SUPABASE_SERVICE_ROLE_KEY;")).toBe(true);
    expect(isUnprotected('const k = process.env["SUPABASE_SERVICE_ROLE_KEY"];')).toBe(true);
    expect(isUnprotected("const { SECRET } = process.env;")).toBe(true);
    expect(isUnprotected('// import "server-only"\nconst k = process.env.SECRET;')).toBe(true);
  });

  it("korunan modüle ve genel değişkenlere izin verir", () => {
    expect(isUnprotected('import "server-only";\nconst k = process.env.SECRET;')).toBe(false);
    expect(isUnprotected("const u = process.env.NEXT_PUBLIC_SUPABASE_URL;")).toBe(false);
    expect(isUnprotected("const e = process.env.NODE_ENV;")).toBe(false);
  });

  it("src altında gizli env okuyan her modül server-only içerir", () => {
    const root = join(process.cwd(), "src");
    const files = readdirSync(root, { recursive: true, encoding: "utf8" }).filter(
      (file) => /\.tsx?$/.test(file) && !/\.test\.tsx?$/.test(file),
    );
    expect(files.length).toBeGreaterThan(0);
    const unprotected = files.filter((file) => isUnprotected(readFileSync(join(root, file), "utf8")));
    expect(unprotected).toEqual([]);
  });
});
