import "server-only";
import { requireRole } from "@/lib/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";

// Kimlik parametresi almaz; profil her zaman oturum sahibinindir.
export async function getOwnProfile() {
  const { id, email, role } = await requireRole("student", "staff", "admin");
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.from("profiles").select("full_name,created_at").eq("id", id).single();
  if (error) throw new Error(`Profil okunamadı (${error.code || "bağlantı"})`);
  return { email, role, fullName: data.full_name as string | null, createdAt: data.created_at as string };
}
