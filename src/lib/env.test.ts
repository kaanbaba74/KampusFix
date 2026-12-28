import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getRateLimitEnv, getSupabaseAdminEnv } from "./env";
import { getPublicEnv } from "./public-env";

function messageOf(run: () => unknown) {
  try {
    run();
  } catch (error) {
    return (error as Error).message;
  }
  throw new Error("hata bekleniyordu");
}

const jwt = (role: string) => `x.${Buffer.from(JSON.stringify({ role })).toString("base64url")}.x`;

describe("ortam değişkenleri", () => {
  beforeEach(() => {
    for (const name of [
      "NEXT_PUBLIC_SUPABASE_URL",
      "NEXT_PUBLIC_SUPABASE_ANON_KEY",
      "SUPABASE_SERVICE_ROLE_KEY",
      "UPSTASH_REDIS_REST_URL",
      "UPSTASH_REDIS_REST_TOKEN",
    ]) {
      vi.stubEnv(name, "");
    }
  });
  afterEach(() => vi.unstubAllEnvs());

  it("boş değişkenleri adıyla ve eksik diye bildirir", () => {
    const message = messageOf(getPublicEnv);
    expect(message).toContain("NEXT_PUBLIC_SUPABASE_URL (eksik)");
    expect(message).toContain("NEXT_PUBLIC_SUPABASE_ANON_KEY (eksik)");
    expect(message).toContain(".env.local");
    expect(messageOf(getSupabaseAdminEnv)).toContain("SUPABASE_SERVICE_ROLE_KEY (eksik)");
    expect(messageOf(getRateLimitEnv)).toContain("UPSTASH_REDIS_REST_TOKEN (eksik)");
  });

  it("geçersiz değeri hata metnine yazmaz", () => {
    vi.stubEnv("UPSTASH_REDIS_REST_URL", "http://sizmamali.example");
    vi.stubEnv("UPSTASH_REDIS_REST_TOKEN", "ornek-deger");
    const message = messageOf(getRateLimitEnv);
    expect(message).toContain("UPSTASH_REDIS_REST_URL (https://");
    expect(message).not.toContain("sizmamali");
    expect(message).not.toContain("ornek-deger");
  });

  it("geçerli değerleri kırpıp döndürür", () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", " https://ornek.supabase.co ");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", jwt("anon"));
    expect(getPublicEnv()).toEqual({
      NEXT_PUBLIC_SUPABASE_URL: "https://ornek.supabase.co",
      NEXT_PUBLIC_SUPABASE_ANON_KEY: jwt("anon"),
    });
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "http://127.0.0.1:54321");
    expect(getPublicEnv().NEXT_PUBLIC_SUPABASE_URL).toBe("http://127.0.0.1:54321");
  });

  it.each([jwt("service_role"), "sb_secret_ornek"])("tarayıcı değişkeninde gizli anahtarı reddeder", (key) => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://ornek.supabase.co");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", key);
    const message = messageOf(getPublicEnv);
    expect(message).toContain("service_role");
    expect(message).not.toContain(key);
  });
});
