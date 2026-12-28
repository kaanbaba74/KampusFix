import { describe, expect, it } from "vitest";
import { buildCsp, getHttpsRedirect } from "./security-headers";

const redirect = (headers: Record<string, string>, path = "/talep?id=1") =>
  getHttpsRedirect(new Headers(headers), path);

describe("HTTPS yönlendirmesi", () => {
  it("HTTP isteğini aynı adresin HTTPS haline yönlendirir", () => {
    expect(redirect({ host: "kampusfix.example", "x-forwarded-proto": "http" })).toBe(
      "https://kampusfix.example/talep?id=1",
    );
  });

  it("çift eğik çizgili yolda başka siteye yönlendirmez", () => {
    const target = redirect({ host: "kampusfix.example", "x-forwarded-proto": "http" }, "//baska.example");
    expect(new URL(target!).host).toBe("kampusfix.example");
  });

  it("HTTPS isteğini ve yerel çalışmayı yönlendirmez", () => {
    expect(redirect({ host: "kampusfix.example", "x-forwarded-proto": "https" })).toBeNull();
    expect(redirect({ host: "localhost:3000", "x-forwarded-proto": "http" })).toBeNull();
    expect(redirect({ host: "127.0.0.1:3456", "x-forwarded-proto": "http" })).toBeNull();
    expect(redirect({ host: "kampusfix.example" })).toBeNull();
  });
});

describe("CSP", () => {
  it("üretimde gevşek kaynak içermez", () => {
    const csp = buildCsp("abc");
    expect(csp).toContain("script-src 'self' 'nonce-abc'");
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).not.toMatch(/unsafe-|\*/);
  });

  it("görsel yalnızca siteden ve Supabase'in imzalı fotoğraf adresinden yüklenir", () => {
    expect(buildCsp("abc")).toContain("; img-src 'self'; ");
    expect(buildCsp("abc", { supabaseUrl: "https://proje.supabase.example/" })).toContain(
      "; img-src 'self' https://proje.supabase.example/storage/v1/object/sign/request-photos/; ",
    );
  });

  it("geliştirmede de unsafe-eval açmaz", () => {
    expect(buildCsp("abc", { isDev: true })).not.toMatch(/unsafe-eval|\*/);
  });
});
