import type { CookieOptions } from "@supabase/ssr";

// Tarayıcıda Supabase istemcisi yok; bu yüzden oturum çerezi JavaScript'e kapalı tutulur.
export const sessionCookieOptions: CookieOptions = {
  path: "/",
  sameSite: "lax",
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
};

// Çerez her oturum yenilemede baştan yazılır; 7 gün hiç girilmezse oturum düşer.
const maxIdleSeconds = 7 * 24 * 60 * 60;

// @supabase/ssr süreyi 400 güne sabitler; silme (0) dışındaki değerler kısaltılır.
export function limitLifetime(options: CookieOptions): CookieOptions {
  return options.maxAge ? { ...options, maxAge: maxIdleSeconds } : options;
}

export const isSessionCookie = (name: string) => /^sb-.+-auth-token(?:\.\d+)?$/.test(name);

export function hasSessionCookie(cookies: { name: string }[]) {
  return cookies.some(({ name }) => isSessionCookie(name));
}
