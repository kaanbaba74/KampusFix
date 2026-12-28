import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { getPublicEnv } from "@/lib/public-env";
import { limitLifetime, sessionCookieOptions } from "./session-cookie";

// Kullanıcının oturumuyla çalışır; RLS geçerlidir. Her istekte yeniden oluşturulmalı.
export async function createSupabaseServerClient() {
  const env = getPublicEnv();
  const store = await cookies();
  return createServerClient(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_ANON_KEY, {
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
