import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { PGlite, type Transaction } from "@electric-sql/pglite";

const migrationsDir = join(process.cwd(), "supabase", "migrations");

export function listMigrations() {
  return readdirSync(migrationsDir)
    .filter((file) => file.endsWith(".sql"))
    .sort();
}

// Supabase'in boş projede hazır verdiği rollerin, auth şemasının ve geniş varsayılan yetkilerin taklidi.
// Yetkiler bilerek geniş: migration'ların bunları geri aldığı ancak böyle sınanır.
const supabaseBase = `
  create role anon nologin;
  create role authenticated nologin;
  create role service_role nologin bypassrls;
  grant usage on schema public to anon, authenticated, service_role;
  alter default privileges in schema public grant all on tables to anon, authenticated, service_role;
  alter default privileges in schema public grant all on sequences to anon, authenticated, service_role;
  alter default privileges in schema public grant all on functions to anon, authenticated, service_role;
  create role supabase_auth_admin nologin noinherit;
  create schema auth;
  create table auth.users (id uuid primary key, email text, raw_user_meta_data jsonb, raw_app_meta_data jsonb, email_confirmed_at timestamptz);
  grant usage on schema auth to supabase_auth_admin, anon, authenticated, service_role;
  create function auth.uid() returns uuid language sql stable as $$
    select nullif(nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub', '')::uuid
  $$;
  grant all on auth.users to supabase_auth_admin;
  create schema storage;
  create table storage.buckets (
    id text primary key, name text not null unique, public boolean default false,
    file_size_limit bigint, allowed_mime_types text[]
  );
  create table storage.objects (
    id uuid primary key default gen_random_uuid(), bucket_id text references storage.buckets (id), name text
  );
  alter table storage.buckets enable row level security;
  alter table storage.objects enable row level security;
  grant usage on schema storage to anon, authenticated, service_role;
  grant all on storage.buckets, storage.objects to anon, authenticated, service_role;
`;

export async function createTestDb() {
  const db = new PGlite();
  await db.exec(supabaseBase);
  for (const file of listMigrations()) {
    await db.exec(readFileSync(join(migrationsDir, file), "utf8"));
  }
  return db;
}

// Her deneme geri alınan bir transaction içinde çalışır; testler birbirini etkilemez.
export async function inRollback(db: PGlite, run: (tx: Transaction) => Promise<void>) {
  await db.transaction(async (tx) => {
    await run(tx);
    await tx.rollback();
  });
}

export const userId = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;

export async function addUser(tx: Transaction, n: number, role = "student") {
  await tx.query("insert into auth.users (id, email, email_confirmed_at) values ($1, $2, now())", [userId(n), `kisi${n}@example.test`]);
  // Profili kayıt trigger'ı açar.
  await tx.query("update public.profiles set full_name = $2, role = $3 where id = $1", [userId(n), `Kişi ${n}`, role]);
  return userId(n);
}

// Data API'nin yaptığını yapar: veritabanı rolünü ve token bilgisini bu transaction için ayarlar.
// claims, token'a yazılmış ek (sahte olabilecek) bilgidir.
export async function actAs(tx: Transaction, id: string | null, claims: Record<string, unknown> = {}) {
  const role = id ? "authenticated" : "anon";
  await tx.query("select set_config('request.jwt.claims', $1, true)", [JSON.stringify({ ...claims, sub: id, role })]);
  await tx.exec(`set local role ${role}`);
}

// Tabloyu RLS'siz okumak için yeniden sahip rolüne döner.
export async function actAsOwner(tx: Transaction) {
  await tx.exec("reset role; select set_config('request.jwt.claims', '', true);");
}

export async function addRequest(tx: Transaction, createdBy: string) {
  const { rows } = await tx.query<{ id: string; status: string; priority: string }>(
    `insert into public.requests (title, description, location, category, created_by)
     values ('Lamba yanmıyor', 'Koridordaki lamba iki gündür yanmıyor.', 'A Blok 2. kat', 'electrical', $1)
     returning id, status, priority`,
    [createdBy],
  );
  return rows[0];
}

// Sıralı tarama ve ayrıca sıralama kapalıyken planın hangi indeksi kullandığını verir.
export async function planOf(tx: Transaction, sql: string) {
  await tx.exec("set local enable_seqscan = off; set local enable_sort = off; set local enable_bitmapscan = off;");
  const { rows } = await tx.query<{ "QUERY PLAN": string }>(`explain ${sql}`);
  return rows.map((row) => row["QUERY PLAN"]).join("\n");
}
