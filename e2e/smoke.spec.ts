import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { checkSite } from "../scripts/smoke-checks.mjs";
import { appUrl, expect, test } from "./app";

// Yayından sonra canlı adrese karşı çalışan komutun kendisi burada sınanır.
test("smoke komutu sağlam sitede bütün denetimleri geçirir", async ({ app }) => {
  expect(app.fake).toBeTruthy();
  const results = await checkSite(appUrl(), { "x-forwarded-proto": "https" });
  expect(results.filter(([, passed]) => !passed)).toEqual([]);
  expect(results.length).toBeGreaterThan(25);
});

test("smoke komutu korumasız siteyi yakalar", async () => {
  const server = createServer((_request, response) => response.end("<html><script>1</script>KampüsFix</html>"));
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address() as AddressInfo;
  const results = await checkSite(`http://127.0.0.1:${port}`);
  await new Promise((resolve) => server.close(resolve));
  // Yalnızca "açılıyor" denetimleri ve hiç yazılmayan x-powered-by geçer.
  const passed = results.filter(([, ok]) => ok).map(([name]) => name);
  expect(passed.every((name) => /açılıyor|x-powered-by|simgesi/.test(name)), passed.join(", ")).toBe(true);
});
