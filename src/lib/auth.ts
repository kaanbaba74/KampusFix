import "server-only";
import { isAuthRetryableFetchError } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import { userRoles, type UserRole } from "./db-enums";
import { hasSessionCookie } from "./supabase/session-cookie";
import { createSupabaseServerClient } from "./supabase/server";
import { withSessionLimit } from "./supabase/timed-fetch";

// Kimliği her istekte Supabase'e doğrulatır (getUser); çerezdeki bilgiye güvenilmez.
export const getCurrentUser = cache(async () => {
  if (!hasSessionCookie((await cookies()).getAll())) return null;
  const result = await withSessionLimit(async (fetch) => (await createSupabaseServerClient(fetch)).auth.getUser());
  if (!result) throw new Error("Supabase Auth zamanında yanıt vermedi");
  const { data, error } = result;
  // Supabase'e ulaşılamadıysa kullanıcı çıkış yapmış sayılmaz; hata sayfası açılır.
  if (isAuthRetryableFetchError(error)) throw new Error("Supabase Auth'a ulaşılamadı");
  return data.user ? { id: data.user.id, email: data.user.email ?? "" } : null;
});

// Korumalı her sayfa, Server Action ve Route Handler ilk satırda bunu veya requireRole() çağırır.
export async function requireUser() {
  return (await getCurrentUser()) ?? redirect("/giris?durum=giris-gerekli");
}

// Rol her istekte veritabanından okunur; token'daki veya istekteki rol bilgisine bakılmaz.
const getUserRole = cache(async (userId: string): Promise<UserRole | null> => {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.from("profiles").select("role").eq("id", userId).maybeSingle();
  // Rol okunamadıysa yetki verilmez; hata sayfası açılır.
  if (error) throw new Error(`Kullanıcı rolü okunamadı (${error.code || "bağlantı"})`);
  return userRoles.find((role) => role === data?.role) ?? null;
});

// Admin, personel yetkisini kendiliğinden almaz; izin verilen her rol açıkça yazılır.
// Yetkisiz kullanıcı "bulunamadı" sayfasını görür, böylece sayfanın varlığı belli olmaz.
export async function requireRole(...allowed: [UserRole, ...UserRole[]]) {
  const user = await requireUser();
  const role = await getUserRole(user.id);
  if (!role || !allowed.includes(role)) notFound();
  return { ...user, role };
}
