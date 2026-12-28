import "server-only";
import { logAuthError } from "@/features/auth/messages";
import { isRateLimited } from "@/lib/rate-limit";
import { createSupabaseDetachedClient } from "@/lib/supabase/server";

// Açık bırakılmış veya çalınmış oturum, parolayı bilmeden kalıcı yetki veremesin diye. Açılan geçici oturum
// yalnızca bellekte yaşar ve hemen kapatılır; kullanıcının kendi oturumu değişmez.
export async function confirmPassword(user: { id: string; email: string }, password: string) {
  if (await isRateLimited("confirmPassword", user.id)) return "tooManyRequests";
  const { auth } = createSupabaseDetachedClient();
  const { data, error } = await auth.signInWithPassword({ email: user.email, password });
  if (error) {
    if (error.code === "invalid_credentials") return "wrongPassword";
    logAuthError("confirmPassword", error);
    return "failed";
  }
  const signOut = await auth.signOut({ scope: "local" });
  if (signOut.error) logAuthError("confirmPassword", signOut.error);
  return data.user.id === user.id ? "confirmed" : "wrongPassword";
}
