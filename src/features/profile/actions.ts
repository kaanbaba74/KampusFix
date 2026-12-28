"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth";
import { errorCode, logEvent } from "@/lib/log";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { profileSchema } from "./schemas";

export type ProfileFormState = { fullName?: string; errors?: string[]; message?: string; saved?: boolean };

export async function updateProfile(_state: ProfileFormState, formData: FormData): Promise<ProfileFormState> {
  const user = await requireRole("student", "staff", "admin");
  // Yalnızca bu alan okunur; istekle gelen rol, kimlik veya başka bir alan veritabanına iletilmez.
  const typed = formData.get("fullName");
  const fullName = typeof typed === "string" ? typed.slice(0, 1000) : "";
  const input = profileSchema.safeParse({ fullName: typed });
  if (!input.success) return { fullName, errors: [input.error.issues[0].message] };

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from("profiles")
    .update({ full_name: input.data.fullName })
    .eq("id", user.id)
    .select("id");
  if (error || data.length !== 1) {
    logEvent("error", "profile.updateProfile", { code: error ? errorCode(error) : "no_row" });
    return { fullName, message: "Profilin kaydedilemedi. Biraz sonra tekrar dene." };
  }
  revalidatePath("/panel/profil");
  return { fullName: input.data.fullName ?? "", saved: true };
}
