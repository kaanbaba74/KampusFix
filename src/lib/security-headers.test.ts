import { describe, expect, it } from "vitest";
import { getHttpsRedirect } from "./security-headers";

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
