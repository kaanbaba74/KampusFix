"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getSiteUrl } from "@/lib/env";
import { logEvent } from "@/lib/log";
import { isRateLimited } from "@/lib/rate-limit";
import { createSupabaseDetachedClient, createSupabaseServerClient } from "@/lib/supabase/server";
import { isSessionCookie, sessionCookieOptions } from "@/lib/supabase/session-cookie";
import { failedForm, invalidForm, type AuthFormState } from "./form-state";
import { accountNeutralProblem, authMessages, logAuthError } from "./messages";
import { changePasswordWithCode, requestResetEmail } from "./password-reset";
import { newPasswordSchema, passwordResetRequestSchema, signInSchema, signUpSchema } from "./schemas";

export async function signUp(_state: AuthFormState, formData: FormData): Promise<AuthFormState> {
  // Yalnızca bu iki alan okunur; istekle gelen rol veya başka bir alan Supabase'e iletilmez.
  const input = signUpSchema.safeParse({ email: formData.get("email"), password: formData.get("password") });
  if (!input.success) return invalidForm(formData, input.error);
  if (await isRateLimited("signUp", input.data.email)) return failedForm(formData, authMessages.tooManyRequests);

  const { data, error } = await createSupabaseDetachedClient().auth.signUp({
    ...input.data,
    options: { emailRedirectTo: `${getSiteUrl()}/kayit/onay` },
  });
  if (data.session) logEvent("error", "auth.signUp", { code: "email_confirmation_off" });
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
  if (await isRateLimited("signIn", input.data.email)) return failedForm(formData, authMessages.tooManyRequests);

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.signInWithPassword(input.data);
  if (error) {
    if (wrongCredentials.includes(error.code ?? "")) return failedForm(formData, authMessages.signInFailed);
    logAuthError("signIn", error);
    return failedForm(formData, accountNeutralProblem(error) ?? authMessages.unavailable);
  }
  // Formdaki değer adres değildir, yalnızca bu sabit sayfayı seçer. Talebi yalnızca öğrenci açabilir; yetkiyi sayfa yine kendisi denetler.
  if (formData.get("devam") === "talep") {
    const { data: profile } = await supabase.from("profiles").select("role").eq("id", data.user.id).maybeSingle();
    if (profile?.role === "student") redirect("/panel/talepler/yeni");
  }
  redirect("/panel");
}

async function clearSessionCookies() {
  const store = await cookies();
  for (const { name } of store.getAll()) {
    if (isSessionCookie(name)) store.set(name, "", { ...sessionCookieOptions, maxAge: 0 });
  }
}

export async function signOut() {
  const supabase = await createSupabaseServerClient();
  // Yalnızca bu cihazdaki oturum kapanır.
  const { error } = await supabase.auth.signOut({ scope: "local" });
  if (error) {
    logAuthError("signOut", error);
    // Supabase'e ulaşılamasa da bu tarayıcıda oturum kalmamalı.
    await clearSessionCookies();
  }
  redirect("/giris?durum=cikis");
}

export async function requestPasswordReset(_state: AuthFormState, formData: FormData): Promise<AuthFormState> {
  const input = passwordResetRequestSchema.safeParse({ email: formData.get("email") });
  if (!input.success) return invalidForm(formData, input.error);
  if (await isRateLimited("requestPasswordReset", input.data.email)) return failedForm(formData, authMessages.tooManyRequests);

  const error = await requestResetEmail(input.data.email);
  if (error) {
    logAuthError("requestPasswordReset", error);
    const problem = accountNeutralProblem(error);
    if (problem) return failedForm(formData, problem);
  }
  return { done: authMessages.resetRequested };
}

export async function resetPassword(_state: AuthFormState, formData: FormData): Promise<AuthFormState> {
  // Önce parola denetlenir; kural hatasında tek kullanımlık kod harcanmaz.
  const input = newPasswordSchema.safeParse({ password: formData.get("password") });
  if (!input.success) return invalidForm(formData, input.error);
  if (await isRateLimited("resetPassword")) return failedForm(formData, authMessages.tooManyRequests);

  const result = await changePasswordWithCode(String(formData.get("code") ?? ""), input.data.password);
  if (result.error) logAuthError("resetPassword", result.error);
  if (result.status !== "changed") return failedForm(formData, authMessages[result.status]);
  await clearSessionCookies();
  redirect("/giris?durum=parola-yenilendi");
}
