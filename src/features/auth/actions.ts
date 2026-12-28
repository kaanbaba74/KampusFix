"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getSiteUrl } from "@/lib/env";
import { createSupabaseDetachedClient, createSupabaseServerClient } from "@/lib/supabase/server";
import { isSessionCookie, sessionCookieOptions } from "@/lib/supabase/session-cookie";
import { failedForm, invalidForm, type AuthFormState } from "./form-state";
import { accountNeutralProblem, authMessages, logAuthError } from "./messages";
import { signInSchema, signUpSchema } from "./schemas";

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

const wrongCredentials = ["invalid_credentials", "email_not_confirmed", "user_banned", "user_not_found"];

export async function signIn(_state: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const input = signInSchema.safeParse({ email: formData.get("email"), password: formData.get("password") });
  if (!input.success) return invalidForm(formData, input.error);

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.signInWithPassword(input.data);
  if (error) {
    if (wrongCredentials.includes(error.code ?? "")) return failedForm(formData, authMessages.signInFailed);
    logAuthError("signIn", error);
    return failedForm(formData, accountNeutralProblem(error) ?? authMessages.unavailable);
  }
  redirect("/panel");
}

export async function signOut() {
  const supabase = await createSupabaseServerClient();
  // Yalnızca bu cihazdaki oturum kapanır.
  const { error } = await supabase.auth.signOut({ scope: "local" });
  if (error) {
    logAuthError("signOut", error);
    // Supabase'e ulaşılamasa da bu tarayıcıda oturum kalmamalı.
    const store = await cookies();
    for (const { name } of store.getAll()) {
      if (isSessionCookie(name)) store.set(name, "", { ...sessionCookieOptions, maxAge: 0 });
    }
  }
  redirect("/giris?durum=cikis");
}
