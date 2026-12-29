import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { checkDeployEnv } from "../../deploy-env";

const valid = {
  VERCEL: "1",
  NEXT_PUBLIC_SUPABASE_URL: "https://ornek.supabase.co",
  NEXT_PUBLIC_SUPABASE_ANON_KEY: "sb_publishable_ornek",
  SUPABASE_SERVICE_ROLE_KEY: "sb_secret_ornek",
  SITE_URL: "https://ornek.vercel.app",
  UPSTASH_REDIS_REST_URL: "https://ornek.upstash.io",
  UPSTASH_REDIS_REST_TOKEN: "ornek",
  CRON_SECRET: "c".repeat(32),
  DATA_CONTROLLER_NAME: "Örnek Kişi",
  CONTACT_EMAIL: "iletisim@example.test",
};
beforeEach(() => {
  for (const [name, value] of Object.entries(valid)) vi.stubEnv(name, value);
});
afterEach(() => vi.unstubAllEnvs());

it("bütün ayarlar tamsa yayına izin verir", () => {
  expect(checkDeployEnv).not.toThrow();
});

it.each(Object.keys(valid).filter((name) => name !== "VERCEL"))("%s eksikse yayını durdurur", (name) => {
  vi.stubEnv(name, "");
  expect(checkDeployEnv).toThrow(`${name} (eksik)`);
});

it.each([
  ["SITE_URL", "http://localhost:3000"],
  ["CRON_SECRET", "kisa-deger"],
  ["CONTACT_EMAIL", "adres-degil"],
  ["NEXT_PUBLIC_SUPABASE_ANON_KEY", "sb_secret_yanlis"],
])("hatalı %s yayını durdurur, değeri yazılmaz", (name, value) => {
  vi.stubEnv(name, value);
  let message = "";
  try {
    checkDeployEnv();
  } catch (error) {
    message = String(error);
  }
  expect(message).toContain(name);
  expect(message).not.toContain(value);
});

it("Vercel dışında boş ayarlarla derlemeyi engellemez", () => {
  for (const name of Object.keys(valid)) vi.stubEnv(name, "");
  expect(checkDeployEnv).not.toThrow();
});
