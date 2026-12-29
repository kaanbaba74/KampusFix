import { afterAll, afterEach, beforeAll, beforeEach, expect, it, vi } from "vitest";
import { fakeSecretKey, startFakeSupabase, type FakeSupabase } from "./fake-supabase";
import { GET } from "@/app/bakim/route";

const secret = "bakim-parolasi-".repeat(3);
const day = 86_400_000;
let fake: FakeSupabase;
let lines: string[];
beforeAll(async () => {
  fake = await startFakeSupabase();
});
afterAll(() => fake.close());
beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", fake.url);
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "sb_publishable_test");
  vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", fakeSecretKey);
  vi.stubEnv("CRON_SECRET", secret);
  lines = [];
  for (const level of ["info", "error"] as const) vi.spyOn(console, level).mockImplementation((line) => void lines.push(String(line)));
  for (const list of [fake.requests, fake.photos, fake.history, fake.state.calls]) list.length = 0;
  fake.files.clear();
  fake.state.failNext = null;
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

const call = (authorization?: string) =>
  GET(new Request("https://kampus.example/bakim", { headers: authorization ? { authorization } : {} }));

let number = 0;
function closedRequest(daysAgo: number) {
  const id = crypto.randomUUID();
  const time = new Date(Date.now() - daysAgo * day).toISOString();
  fake.photos.push({ id, owner_id: "x", source_hash: "x", created_at: new Date(Date.now() - 200 * day).toISOString() });
  fake.files.set(`${id}.webp`, Buffer.from("görüntü"));
  fake.addRequest("x", ++number, { status: "closed", photo_id: id });
  const request = fake.requests.at(-1)!;
  fake.history.push({ request_id: request.id, actor_id: null, action: "request.status_changed", from: "progress", to: "closed", created_at: time });
  return { id, request };
}

it.each([undefined, "", secret, `Bearer ${secret}x`, "Bearer undefined", "Bearer "])("parolasız veya yanlış çağrı reddedilir (%s)", async (header) => {
  closedRequest(91);
  expect((await call(header)).status).toBe(401);
  expect(fake.state.calls).toEqual([]);
});

it.each(["", "kisa"])("parola tanımsız veya kısaysa hiçbir çağrı geçmez (%s)", async (value) => {
  vi.stubEnv("CRON_SECRET", value);
  expect((await call(`Bearer ${value}`)).status).toBe(401);
  expect(fake.state.calls).toEqual([]);
});

it("süresi dolan fotoğrafı dosyasıyla siler, talep ve yeni kapananın fotoğrafı kalır", async () => {
  const old = closedRequest(91);
  const recent = closedRequest(10);
  const response = await call(`Bearer ${secret}`);
  expect(response.status).toBe(200);
  expect(response.headers.get("Cache-Control")).toBe("no-store");
  expect([...fake.files.keys()]).toEqual([`${recent.id}.webp`]);
  expect(fake.photos.map(({ id }) => id)).toEqual([recent.id]);
  expect([old.request.photo_id, recent.request.photo_id]).toEqual([null, recent.id]);
  expect(JSON.parse(lines.at(-1)!)).toMatchObject({ event: "photos.maintenance", released: 1, removed: 1 });
});

it("dosya silinemezse 500 döner, kayıt kalır ve sonraki çağrı tamamlar", async () => {
  closedRequest(91);
  fake.state.failNext = { path: "/storage/v1/object/request-photos", status: 500, code: "XX000" };
  expect((await call(`Bearer ${secret}`)).status).toBe(500);
  expect(fake.photos).toHaveLength(1);
  expect((await call(`Bearer ${secret}`)).status).toBe(200);
  expect([fake.photos.length, fake.files.size]).toEqual([0, 0]);
});
