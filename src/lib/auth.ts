import "server-only";
import { isAuthRetryableFetchError } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { hasSessionCookie } from "./supabase/session-cookie";
import { createSupabaseServerClient } from "./supabase/server";

// Kimliği her istekte Supabase'e doğrulatır (getUser); çerezdeki bilgiye güvenilmez.
export const getCurrentUser = cache(async () => {
  if (!hasSessionCookie((await cookies()).getAll())) return null;
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.getUser();
  // Supabase'e ulaşılamadıysa kullanıcı çıkış yapmış sayılmaz; hata sayfası açılır.
  if (isAuthRetryableFetchError(error)) throw new Error("Supabase Auth'a ulaşılamadı");
  return data.user ? { id: data.user.id, email: data.user.email ?? "" } : null;
});

// Korumalı her sayfa, Server Action ve Route Handler ilk satırda bunu çağırır. Rol kontrolü Faz 6'da.
export async function requireUser() {
  return (await getCurrentUser()) ?? redirect("/giris?durum=giris-gerekli");
}
