"use server";

import { getSiteUrl } from "@/lib/env";
import { createSupabaseDetachedClient } from "@/lib/supabase/server";
import { failedForm, invalidForm, type AuthFormState } from "./form-state";
import { accountNeutralProblem, authMessages, logAuthError } from "./messages";
import { signUpSchema } from "./schemas";

export async function signUp(_state: AuthFormState, formData: FormData): Promise<AuthFormState> {
  // Yalnızca bu iki alan okunur; istekle gelen rol veya başka bir alan Supabase'e iletilmez.
  const input = signUpSchema.safeParse({ email: formData.get("email"), password: formData.get("password") });
  if (!input.success) return invalidForm(formData, input.error);

  const { data, error } = await createSupabaseDetachedClient().auth.signUp({
    ...input.data,
    options: { emailRedirectTo: `${getSiteUrl()}/kayit/onay` },
  });
  if (data.session) console.error("[auth] signUp: Supabase panelinde e-posta onayı kapalı görünüyor");
  if (error) {
    logAuthError("signUp", error);
    if (error.code === "weak_password") return failedForm(formData, authMessages.weakPassword);
    const problem = accountNeutralProblem(error);
    if (problem) return failedForm(formData, problem);
  }
  return { done: authMessages.signUpDone };
}
