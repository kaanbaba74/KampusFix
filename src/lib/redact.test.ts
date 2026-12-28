import { afterEach, describe, expect, it, vi } from "vitest";
import { redactConsole, redactText } from "./redact";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("log maskeleme", () => {
  it.each([
    ["parola", "parola=cok-gizli-1", "cok-gizli-1"],
    ["JSON alanı", '{"password":"a b\\"c d","id":5}', "c d"],
    ["nesne alanı", "{ access_token: 'abc def' }", "abc def"],
    ["yetki başlığı", "Authorization: Bearer abcdefgh12345", "abcdefgh12345"],
    ["çerez", "Cookie: a=ilk; b=ikinci", "ikinci"],
    ["JWT", "oturum eyJhbGciOi.eyJzdWIi.imza-1 bitti", "imza-1"],
    ["Supabase gizli anahtarı", "anahtar sb_secret_ornek1", "ornek1"],
    ["adres içi parola", "postgres://kullanici:p4rola@db.ornek.com/x", "p4rola"],
    ["e-posta", "kullanıcı ali.veli@ornek.edu.tr bulunamadı", "ali.veli"],
    ["telefon", "ara: 0532 123 45 67", "123 45"],
    ["kimlik no", "no 12345678901", "12345678901"],
  ])("%s gizlenir", (_name, text, secret) => {
    const result = redactText(text);
    expect(result).toContain("[gizli]");
    expect(result).not.toContain(secret);
  });

  it("gizli env değerini metnin neresinde olursa olsun gizler", () => {
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "ornek-deger-123");
    expect(redactText("yanıt: ornek-deger-123!")).toBe("yanıt: [gizli]!");
  });

  it("hata ayıklama bilgisini korur", () => {
    const text = "Error: kayıt bulunamadı\n    at C:\\app\\next@16.5.1\\x.js:1:240 { digest: '3573359874' }";
    expect(redactText(text)).toBe(text);
    const env = "Ortam değişkenleri hatalı:\n- UPSTASH_REDIS_REST_TOKEN (eksik)\n- SUPABASE_SERVICE_ROLE_KEY (eksik)";
    expect(redactText(env)).toBe(env);
  });

  it("console'a verilen Error nesnesini nedeniyle birlikte gizler", () => {
    const methods = ["log", "info", "warn", "error", "debug"] as const;
    const spies = methods.map((method) => vi.spyOn(console, method).mockImplementation(() => {}));
    redactConsole();
    console.error("⨯", new Error("dış", { cause: new Error("token=abc12345") }));
    const output = String(spies[3].mock.calls[0][0]);
    expect(output).toContain("dış");
    expect(output).toContain("token=[gizli]");
    expect(output).not.toContain("abc12345");
  });
});
