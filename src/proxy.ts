import { NextResponse, type NextRequest } from "next/server";
import { buildCsp, getHttpsRedirect } from "@/lib/security-headers";
import { refreshSession } from "@/lib/supabase/refresh-session";

// İlk filtre. Asıl koruma sayfadaki requireUser() ve veritabanındaki RLS'dir.
const protectedPath = /^\/panel(?:\/|$)/;
const isProduction = process.env.NODE_ENV === "production";

export async function proxy(request: NextRequest) {
  if (isProduction) {
    const { pathname, search } = request.nextUrl;
    const target = getHttpsRedirect(request.headers, pathname + search);
    if (target) return NextResponse.redirect(target, 308);
  }

  const session = await refreshSession(request);
  const isPageVisit = request.method === "GET" || request.method === "HEAD";
  if (session.signedOut && isPageVisit && protectedPath.test(request.nextUrl.pathname)) {
    const target = request.nextUrl.clone();
    target.pathname = "/giris";
    target.search = "?durum=giris-gerekli";
    const response = NextResponse.redirect(target);
    session.applyTo(response);
    return response;
  }

  const csp = buildCsp(btoa(crypto.randomUUID()), {
    isDev: !isProduction,
    supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL,
  });
  // Oturum yenilendiyse request.headers yeni çerezi taşır. Next.js nonce'u istek başlığından okuyup kendi betiklerine ekler.
  const headers = new Headers(request.headers);
  headers.set("Content-Security-Policy", csp);
  const response = NextResponse.next({ request: { headers } });
  response.headers.set("Content-Security-Policy", csp);
  session.applyTo(response);
  return response;
}

export const config = { matcher: "/((?!_next/static|_next/image).*)" };
