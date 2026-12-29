import { createClient } from "@supabase/supabase-js";
import { describe, expect, it } from "vitest";
import { getSupabaseAdminEnv } from "@/lib/env";
import { isHealthy } from "@/lib/health";
import { getPublicEnv } from "@/lib/public-env";

const tables = ["profiles", "requests", "request_comments", "audit_log", "request_photos"];
const noId = "00000000-0000-4000-8000-000000000000";
const permissionDenied = "42501";

// Env değerleri her testte okunur; eksikse hata yalnızca değişken adını yazar.
function connect(kind: "anon" | "service") {
  const { NEXT_PUBLIC_SUPABASE_URL: url, NEXT_PUBLIC_SUPABASE_ANON_KEY: anonKey } = getPublicEnv();
  const key = kind === "anon" ? anonKey : getSupabaseAdminEnv().SUPABASE_SERVICE_ROLE_KEY;
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

// Hiçbir test veri yazmaz veya satır içeriği yazdırmaz.
describe("uzak Supabase projesi", () => {
  it("sağlık denetimi çalışan projeyi tanır", async () => {
    expect(await isHealthy()).toBe(true);
  });

  it.each(tables)("%s: tablo var ve service_role okuyabiliyor", async (table) => {
    const { error } = await connect("service").from(table).select("id").limit(1);
    expect(error?.code ?? "hata yok").toBe("hata yok");
  });

  it.each(tables)("%s: anon erişimi reddediliyor", async (table) => {
    const { error } = await connect("anon").from(table).select("id").limit(1);
    expect(error?.code).toBe(permissionDenied);
  });

  it.each(["submission_id", "photo_id"])("requests.%s kolonu var", async (column) => {
    const { error } = await connect("service").from("requests").select(column).limit(1);
    expect(error?.code ?? "hata yok").toBe("hata yok");
  });

  it("request_comments.submission_id kolonu var", async () => {
    const { error } = await connect("service").from("request_comments").select("submission_id").limit(1);
    expect(error?.code ?? "hata yok").toBe("hata yok");
  });

  it.each(["get_request_comments", "get_request_history"])("%s: anon çağıramıyor", async (name) => {
    const { error } = await connect("anon").rpc(name, { for_request: noId, skip_rows: 0, take_rows: 1 });
    expect(error?.code).toBe(permissionDenied);
  });

  it("personel fonksiyonları: anon çağıramıyor", async () => {
    const filter = {
      only_status: null, only_category: null, only_priority: null, only_assignee: null, only_unassigned: false, skip_rows: 0, take_rows: 1,
    };
    expect((await connect("anon").rpc("get_team_requests", filter)).error?.code).toBe(permissionDenied);
    expect((await connect("anon").rpc("get_request_assignee", { for_request: noId })).error?.code).toBe(permissionDenied);
  });

  it("bildirimler: anon da sunucu anahtarı da okuyamıyor ve değiştiremiyor", async () => {
    for (const kind of ["anon", "service"] as const) {
      const table = () => connect(kind).from("notifications");
      expect((await table().select("id").limit(1)).error?.code).toBe(permissionDenied);
      expect((await table().update({ is_read: true }).eq("id", noId)).error?.code).toBe(permissionDenied);
    }
  });

  it("yönetici okumaları: anon ve sunucu anahtarı çağıramıyor", async () => {
    const page = { skip_rows: 0, take_rows: 1 };
    for (const kind of ["anon", "service"] as const) {
      const users = await connect(kind).rpc("get_users", { only_id: null, only_role: null, ...page });
      const audit = await connect(kind).rpc("get_audit_log", { only_action: null, only_actor: null, from_day: null, to_day: null, ...page });
      expect([users.error?.code, audit.error?.code]).toEqual([permissionDenied, permissionDenied]);
    }
  });

  it("fotoğraf deposu özel, yalnızca 3 MB'a kadar WebP alıyor", async () => {
    const { data, error } = await connect("service").storage.getBucket("request-photos");
    expect(error?.name ?? "hata yok").toBe("hata yok");
    expect(data).toMatchObject({ public: false, file_size_limit: 3 * 1024 * 1024, allowed_mime_types: ["image/webp"] });
  });

  it("temizlik listesi: anon çağıramıyor, sunucu çağırabiliyor", async () => {
    expect((await connect("anon").rpc("stale_request_photos")).error?.code).toBe(permissionDenied);
    expect((await connect("service").rpc("stale_request_photos")).error?.code ?? "hata yok").toBe("hata yok");
  });

  // Yetkili çağrı süresi dolan fotoğrafı ayıracağı için burada yalnızca yetkisiz çağrı denenir.
  it("fotoğraf saklama süresi: anon çağıramıyor", async () => {
    const { error } = await connect("anon").rpc("release_expired_photos");
    expect(error?.code).toBe(permissionDenied);
    expect(error?.message).toContain("permission denied");
  });

  it("audit_log service_role ile bile değiştirilemiyor", async () => {
    // Eşleşen kayıt yok; yetki verilmiş olsa bile veri değişmez.
    const { error } = await connect("service").from("audit_log").update({ action: "a.b" }).eq("record_id", noId);
    expect(error?.code).toBe(permissionDenied);
  });

  it("profiles, service_role ile doğrudan değiştirilemiyor", async () => {
    const { error } = await connect("service").from("profiles").update({ role: "student" }).eq("id", noId);
    expect(error?.code).toBe(permissionDenied);
  });

  it("rol değiştirme: anon çağıramıyor, admin olmayan adına çalışmıyor", async () => {
    // Bu kimlikte kimse yok; fonksiyon yazmadan önce hata verir.
    const args = { actor_id: noId, target_id: noId, expected_role: "student", new_role: "student" };
    const asAnon = await connect("anon").rpc("change_user_role", args);
    expect(asAnon.error?.code).toBe(permissionDenied);
    expect(asAnon.error?.message).toContain("permission denied");
    const asServer = await connect("service").rpc("change_user_role", args);
    expect(asServer.error?.message).toBe("rolü yalnızca admin değiştirebilir");
  });
});

describe("uzak Supabase Auth", () => {
  it("e-postayla kayıt açık, e-posta onayı zorunlu, anonim giriş kapalı", async () => {
    const { NEXT_PUBLIC_SUPABASE_URL: url, NEXT_PUBLIC_SUPABASE_ANON_KEY: apikey } = getPublicEnv();
    const response = await fetch(`${url}/auth/v1/settings`, { headers: { apikey } });
    const settings = await response.json();
    expect({
      email: settings.external?.email,
      anonymous: settings.external?.anonymous_users,
      signupDisabled: settings.disable_signup,
      autoconfirm: settings.mailer_autoconfirm,
    }).toEqual({ email: true, anonymous: false, signupDisabled: false, autoconfirm: false });
  });

  it("her auth kullanıcısının profili var", async () => {
    const supabase = connect("service");
    // Geliştirme projesi içindir; ilk 1000 kullanıcıya bakar ve yalnızca sayı bildirir.
    const users = await supabase.auth.admin.listUsers({ perPage: 1000 });
    const profiles = await supabase.from("profiles").select("id").limit(1000);
    expect(users.error?.code ?? profiles.error?.code ?? "hata yok").toBe("hata yok");
    const ids = new Set(profiles.data?.map(({ id }) => id));
    expect(users.data.users.filter(({ id }) => !ids.has(id)).length).toBe(0);
  });
});
