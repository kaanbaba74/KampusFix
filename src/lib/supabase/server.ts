import "server-only";
import { createServerClient } from "@supabase/ssr";
import { createClient, type SupportedStorage } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { getPublicEnv } from "@/lib/public-env";
import { createTimedFetch } from "./timed-fetch";
import { limitLifetime, sessionCookieOptions } from "./session-cookie";

// Kullanıcının oturumuyla çalışır; RLS geçerlidir. Her istekte yeniden oluşturulmalı.
export async function createSupabaseServerClient(fetch = createTimedFetch()) {
  const env = getPublicEnv();
  const store = await cookies();
  return createServerClient(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_ANON_KEY, {
    global: { fetch },
    cookieOptions: sessionCookieOptions,
    cookies: {
      getAll: () => store.getAll(),
      setAll(items) {
        try {
          for (const { name, value, options } of items) store.set(name, value, limitLifetime(options));
        } catch {
          // Server Component çerez yazamaz; yenilenen oturumu proxy.ts yazar.
        }
      },
    },
  });
}

// Çerez okumaz ve yazmaz; oturumu tarayıcıya verilmeyen işlemler (kayıt, parola sıfırlama) içindir.
// PKCE: onay sonrası token'lar adres çubuğuna yazılmaz, yalnızca bu istemci olmadan işe yaramayan bir kod gelir.
export function createSupabaseDetachedClient(auth: { storage?: SupportedStorage; storageKey?: string } = {}) {
  const env = getPublicEnv();
  return createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_ANON_KEY, {
    global: { fetch: createTimedFetch() },
    auth: {
      ...auth,
      flowType: "pkce",
      // Depo verilmezse her şey bellekte kalır ve istekle birlikte silinir.
      persistSession: Boolean(auth.storage),
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}
