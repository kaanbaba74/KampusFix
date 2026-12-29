import { spawnSync } from "node:child_process";
import { createServer, type AddressInfo } from "node:net";
import { fakeSecretKey } from "../tests/auth/fake-supabase";

async function freePort() {
  const server = createServer();
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address() as AddressInfo;
  await new Promise((resolve) => server.close(resolve));
  return port;
}

export default async function globalSetup() {
  const [fakePort, appPort] = [await freePort(), await freePort()];
  // Bütün değişkenler burada verilir: Next.js, tanımlı değişkenin yerine .env.local'daki gerçek değeri koymaz.
  Object.assign(process.env, {
    E2E_FAKE_PORT: String(fakePort),
    E2E_APP_PORT: String(appPort),
    NEXT_PUBLIC_SUPABASE_URL: `http://127.0.0.1:${fakePort}`,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: "sb_publishable_test",
    SUPABASE_SERVICE_ROLE_KEY: fakeSecretKey,
    SITE_URL: `http://127.0.0.1:${appPort}`,
    UPSTASH_REDIS_REST_URL: "",
    UPSTASH_REDIS_REST_TOKEN: "",
    CRON_SECRET: "e2e-bakim-".repeat(4),
    DATA_CONTROLLER_NAME: "Örnek Kişi",
    CONTACT_EMAIL: "iletisim@example.test",
    NEXT_TELEMETRY_DISABLED: "1",
  });
  const build = spawnSync(process.execPath, ["node_modules/next/dist/bin/next", "build"], {
    encoding: "utf8",
    env: { ...process.env, NODE_ENV: "production" },
  });
  if (build.status !== 0) throw new Error(`Derleme başarısız:\n${build.stdout}\n${build.stderr}`);
}
