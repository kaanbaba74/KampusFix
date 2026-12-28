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
  create schema auth;
  create table auth.users (id uuid primary key, email text);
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
  await tx.query("insert into auth.users (id, email) values ($1, $2)", [userId(n), `kisi${n}@example.test`]);
  await tx.query("insert into public.profiles (id, full_name, role) values ($1, $2, $3)", [
    userId(n),
    `Kişi ${n}`,
    role,
  ]);
  return userId(n);
}
