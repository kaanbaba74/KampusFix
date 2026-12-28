import "server-only";
import { notFound } from "next/navigation";
import { z } from "zod";
import { requireRole } from "@/lib/auth";
import type { UserRole } from "@/lib/db-enums";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { UserFilter } from "./user-filter";

export type ManagedUser = {
  id: string;
  full_name: string | null;
  email: string | null;
  email_confirmed: boolean;
  role: UserRole;
  created_at: string;
};

export const userPageSize = 20;

async function readUsers(only_id: string | null, only_role: UserRole | null, skip_rows: number, take_rows: number) {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.rpc("get_users", { only_id, only_role, skip_rows, take_rows });
  if (error) throw new Error(`Kullanıcılar okunamadı (${error.code || "bağlantı"})`);
  return data as ManagedUser[];
}

export async function getUserPage({ role, page }: UserFilter) {
  await requireRole("admin");
  // Bir kayıt fazla istenir; geldiyse sonraki sayfa vardır.
  const rows = await readUsers(null, role ?? null, (page - 1) * userPageSize, userPageSize + 1);
  return { users: rows.slice(0, userPageSize), hasNext: rows.length > userPageSize };
}

export async function getManagedUser(id: string) {
  const viewer = await requireRole("admin");
  if (!z.uuid().safeParse(id).success) notFound();
  const [user] = await readUsers(id, null, 0, 1);
  return { user: user ?? notFound(), viewer };
}
