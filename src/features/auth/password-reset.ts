import "server-only";
import { isAuthRetryableFetchError, type AuthError } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { getSiteUrl } from "@/lib/env";
import { createSupabaseDetachedClient } from "@/lib/supabase/server";
import { sessionCookieOptions } from "@/lib/supabase/session-cookie";

// PKCE doğrulayıcısını kütüphane yerine biz saklarız. Kütüphane, e-posta gönderilemeyince (yalnızca kayıtlı
// hesapta olur) çerezi siler ve yanıt başlıklarından hesabın varlığı anlaşılırdı.
const verifierCookie = "parola-yenileme";
const separator = "|";
const maxVerifiers = 3;
const storageKey = "parola";
const verifierKey = `${storageKey}-code-verifier`;

async function readVerifiers() {
  const value = (await cookies()).getAll().find(({ name }) => name === verifierCookie)?.value;
  return value ? value.split(separator).slice(0, maxVerifiers) : [];
}

function memoryClient(verifier?: string) {
  const items = new Map<string, string>();
  // Kütüphane depodaki değerleri JSON olarak okur.
  if (verifier) items.set(verifierKey, JSON.stringify(verifier));
  let created: string | undefined;
  const supabase = createSupabaseDetachedClient({
    storageKey,
    storage: {
      getItem: (key) => items.get(key) ?? null,
      setItem(key, value) {
        if (key === verifierKey) created = JSON.parse(value);
        items.set(key, value);
      },
      removeItem: (key) => void items.delete(key),
    },
  });
  return { supabase, createdVerifier: () => created };
}

export async function requestResetEmail(email: string): Promise<AuthError | null> {
  const { supabase, createdVerifier } = memoryClient();
  const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${getSiteUrl()}/parola-yenile` });
  const verifier = createdVerifier();
  if (!verifier) throw new Error("PKCE doğrulayıcısı üretilmedi");
  // Son birkaç istek saklanır; ikinci istek ilk e-postadaki bağlantıyı bozmaz. Sonuç ne olursa olsun yazılır.
  const verifiers = [verifier, ...(await readVerifiers())].slice(0, maxVerifiers);
  (await cookies()).set(verifierCookie, verifiers.join(separator), { ...sessionCookieOptions, maxAge: 2 * 60 * 60 });
  return error;
}

type ResetResult = {
  status: "changed" | "resetLinkInvalid" | "resetFailed" | "weakPassword" | "unavailable";
  error?: AuthError;
};

// Koddan açılan oturum yalnızca bu istekte bellekte yaşar; tarayıcıya yazılmaz.
export async function changePasswordWithCode(code: string, password: string): Promise<ResetResult> {
  if (!code || code.length > 200) return { status: "resetLinkInvalid" };

  for (const verifier of await readVerifiers()) {
    const { supabase } = memoryClient(verifier);
    const exchange = await supabase.auth.exchangeCodeForSession(code);
    if (exchange.error?.code === "bad_code_verifier") continue;
    if (exchange.error) {
      const unreachable = isAuthRetryableFetchError(exchange.error);
      return { status: unreachable ? "unavailable" : "resetLinkInvalid", error: exchange.error };
    }

    const { error } = await supabase.auth.updateUser({ password });
    // Eski parolanın aynısı yazıldıysa istenen parola zaten geçerlidir.
    const changed = !error || error.code === "same_password";
    // Parolayı bilen başka biri varsa onun oturumu da kapanır. Başarısız denemede yalnızca geçici oturum kapanır.
    const signOut = await supabase.auth.signOut({ scope: changed ? "global" : "local" });
    if (!changed) return { status: error.code === "weak_password" ? "weakPassword" : "resetFailed", error };
    (await cookies()).set(verifierCookie, "", { ...sessionCookieOptions, maxAge: 0 });
    return { status: "changed", error: signOut.error ?? undefined };
  }
  return { status: "resetLinkInvalid" };
}
