import { createServerClient } from "@supabase/ssr";
import { isAuthRetryableFetchError } from "@supabase/supabase-js";
import type { NextRequest, NextResponse } from "next/server";
import { getPublicEnv } from "@/lib/public-env";
import { withSessionLimit } from "./timed-fetch";
import { hasSessionCookie, limitLifetime, sessionCookieOptions } from "./session-cookie";

// Süresi dolan oturumu yeniler. Yeni çerezler hem bu isteğe hem de applyTo ile yanıta yazılır.
export async function refreshSession(request: NextRequest) {
  const writes: ((response: NextResponse) => void)[] = [];
  const applyTo = (response: NextResponse) => writes.forEach((write) => write(response));
  if (!hasSessionCookie(request.cookies.getAll())) return { signedOut: true, applyTo };

  const env = getPublicEnv();
  const result = await withSessionLimit((fetch) => {
    const supabase = createServerClient(env.NEXT_PUBLIC_SUPABASE_URL, env.NEXT_PUBLIC_SUPABASE_ANON_KEY, {
      global: { fetch },
      cookieOptions: sessionCookieOptions,
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll(items, headers) {
          for (const { name, value } of items) request.cookies.set(name, value);
          writes.push((response) => {
            for (const { name, value, options } of items) response.cookies.set(name, value, limitLifetime(options));
            for (const [name, value] of Object.entries(headers)) response.headers.set(name, value);
          });
        },
      },
    });
    return supabase.auth.getClaims();
  });
  // Süre doldu: oturum yok sayılmaz, kararı sayfadaki kontrol verir. O ana kadar yenilenen çerez yine yazılır.
  if (!result) return { signedOut: false, applyTo };
  const { data, error } = result;
  // Supabase'e ulaşılamadıysa oturum yok sayılmaz; kararı sayfadaki kontrol verir.
  return { signedOut: !data && !isAuthRetryableFetchError(error), applyTo };
}
