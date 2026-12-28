import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { logEvent, structureConsole } from "./log";

const methods = ["log", "info", "warn", "error", "debug"] as const;
let lines: string[];
beforeEach(() => {
  lines = [];
  for (const method of methods) vi.spyOn(console, method).mockImplementation((line) => void lines.push(String(line)));
});
afterEach(() => vi.restoreAllMocks());

describe("log satırı", () => {
  it("tek satırlık JSON'dur; zaman, düzey ve olay adı taşır", () => {
    logEvent("error", "requests.createRequest", { code: "XX000", ms: 12, extra: undefined });
    expect(lines).toHaveLength(1);
    expect(lines[0]).not.toContain("\n");
    expect(JSON.parse(lines[0])).toEqual({
      time: expect.stringMatching(/^\d{4}-\d\d-\d\dT.*Z$/),
      level: "error",
      event: "requests.createRequest",
      code: "XX000",
      ms: 12,
    });
  });

  it("alana yanlışlıkla yazılan e-posta ve anahtarı gizler, uzun metni keser", () => {
    logEvent("warn", "x", { code: "ali@ornek.edu.tr", key: "sb_secret_ornek1", long: "a".repeat(5000) });
    expect(lines[0]).not.toMatch(/ali@|ornek1/);
    expect(lines[0].length).toBeLessThan(500);
  });
});

describe("Next.js ve kütüphanelerin console satırları", () => {
  it("aynı biçime çevrilir; hata nedeni ve kodu korunur, gizli değer yazılmaz", () => {
    structureConsole();
    const error = Object.assign(new Error("dış", { cause: new Error("token=abc12345") }), { digest: "42" });
    console.error("⨯", error);
    const line = JSON.parse(lines[0]);
    expect(line).toMatchObject({ level: "error", event: "console" });
    expect(line.message).toMatch(/dış[\s\S]*digest=42[\s\S]*neden: [\s\S]*token=\[gizli\]/);
    expect(lines[0]).not.toContain("abc12345");
  });

  it("nesnenin içeriğini değil yalnızca alan adlarını yazar", () => {
    structureConsole();
    console.log("satır", { title: "Lamba yanmıyor", full_name: "Ayşe Yılmaz" });
    expect(JSON.parse(lines[0]).message).toBe("satır {title,full_name}");
  });

  it("hazır log satırını ikinci kez sarmaz, boş satır yazmaz", () => {
    structureConsole();
    logEvent("info", "deneme");
    console.log("");
    expect(lines).toHaveLength(1);
    expect(JSON.parse(lines[0]).event).toBe("deneme");
  });
});

it("src altında console yalnızca log.ts içinde kullanılır", () => {
  const root = join(process.cwd(), "src");
  const users = readdirSync(root, { recursive: true, encoding: "utf8" })
    .filter((file) => /\.tsx?$/.test(file) && !file.includes(".test."))
    .filter((file) => /\bconsole\s*[.[]/.test(readFileSync(join(root, file), "utf8")));
  expect(users.map((file) => file.replaceAll("\\", "/"))).toEqual(["lib/log.ts"]);
});
